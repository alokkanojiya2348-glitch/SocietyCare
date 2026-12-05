import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import { env } from "./env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const kbPath = path.resolve(__dirname, "../../knowledge-base.md");

let cachedKb: string | null = null;

export function getKnowledgeBase(): string {
  if (cachedKb !== null) return cachedKb;
  try {
    cachedKb = fs.readFileSync(kbPath, "utf-8");
  } catch {
    cachedKb = "Society knowledge base is currently unavailable.";
  }
  return cachedKb;
}

const aiClient = env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })
  : null;

export function isAiEnabled(): boolean {
  return aiClient !== null;
}

const AI_TIMEOUT_MS = 8_000;

export async function generateAiText(prompt: string): Promise<string | null> {
  if (!aiClient) return null;
  try {
    const response = await aiClient.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: prompt,
      config: {
        abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
      },
    });
    return response.text?.trim() || null;
  } catch (err) {
    console.warn("[AI] Gemini generateContent failed, using fallback:", (err as Error).message);
    return null;
  }
}

export async function generateAiJson<T>(prompt: string): Promise<T | null> {
  if (!aiClient) return null;
  try {
    const response = await aiClient.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
      },
    });
    const raw = response.text?.trim();
    if (!raw) return null;
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    return JSON.parse(cleaned) as T;
  } catch (err) {
    console.warn("[AI] Gemini JSON generation failed, using fallback:", (err as Error).message);
    return null;
  }
}

export async function summarizeTicketThread(input: {
  ticketNumber: number;
  subject: string;
  description: string;
  wing?: string | null;
  flatNumber?: string | null;
  category: string;
  priority: string;
  status: string;
  replies: { authorName: string; authorType: string; body: string }[];
}): Promise<string> {
  const flatLabel = [input.wing, input.flatNumber].filter(Boolean).join("-") || "Unspecified Flat";
  const localSummary = `• Complaint #${input.ticketNumber} (${flatLabel}) — ${input.category}, ${input.priority} priority.\n• Issue: ${input.subject}\n• Current status: ${input.status} (${input.replies.length} ${input.replies.length === 1 ? "reply" : "replies"} logged).`;

  // Skip AI call for short/new complaints; reserve Gemini for multi-reply threads or long descriptions.
  if (input.replies.length < 2 && input.description.trim().length <= 220) {
    return localSummary;
  }

  const threadText = input.replies
    .map((r) => `- ${r.authorName} (${r.authorType}): ${r.body}`)
    .join("\n");

  const aiSummary = await generateAiText(`
You are an assistant for ${env.SOCIETY_NAME}. Summarize this resident complaint concisely in 2-3 bullet points (max 60 words total) for the maintenance technician/secretary.

Complaint #${input.ticketNumber} | Flat: ${flatLabel} | Category: ${input.category} | Priority: ${input.priority} | Status: ${input.status}
Subject: ${input.subject}
Description: ${input.description}
Replies:
${threadText || "No replies yet."}
`);

  return aiSummary || localSummary;
}

export async function polishStaffReply(input: {
  draft: string;
  residentName: string;
  ticketNumber: number;
  subject?: string;
  status?: string;
  wing?: string | null;
  flatNumber?: string | null;
}): Promise<string> {
  const flatLabel = [input.wing, input.flatNumber].filter(Boolean).join("-") || "your flat";
  const hasDraft = input.draft.trim().length > 0;

  const prompt = hasDraft
    ? `Rewrite the following rough maintenance staff note into a polite, clear, professional reply from ${env.SOCIETY_NAME} to resident ${input.residentName} (${flatLabel}) regarding Complaint #${input.ticketNumber}. Keep it concise (2-4 sentences). Do not invent facts not in the draft.

Rough draft:
"${input.draft.trim()}"`
    : `Write a polite, concise (2-3 sentences) status update reply from ${env.SOCIETY_NAME} to resident ${input.residentName} (${flatLabel}) regarding Complaint #${input.ticketNumber} ("${input.subject || "Maintenance Request"}", current status: ${input.status || "open"}).`;

  const polished = await generateAiText(prompt);
  if (polished) return polished;

  if (!hasDraft) {
    const statusMsg =
      input.status === "resolved" || input.status === "closed"
        ? `Your complaint regarding "${input.subject || "your request"}" has been resolved. Please let us know if you need any further assistance.`
        : `Our maintenance team is actively looking into "${input.subject || "your request"}" and will update you shortly.`;
    return `Dear ${input.residentName},\n\nRegarding Complaint #${input.ticketNumber} (${flatLabel}): ${statusMsg}\n\n— ${env.SOCIETY_NAME} Maintenance Team`;
  }

  return `Dear ${input.residentName},\n\nRegarding your Complaint #${input.ticketNumber} (${flatLabel}): ${input.draft.trim()}\n\nThank you for your patience.\n— ${env.SOCIETY_NAME} Maintenance Team`;
}
