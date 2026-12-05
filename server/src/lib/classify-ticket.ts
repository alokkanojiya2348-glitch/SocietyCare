import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  type TicketCategory,
  type TicketPriority,
} from "@societycare/core";
import { generateAiJson, getKnowledgeBase } from "./ai.js";

export interface ClassificationResult {
  category: TicketCategory;
  priority: TicketPriority;
  wing: string | null;
  flatNumber: string | null;
  isInfoQuery: boolean;
  shortSummary: string;
}

const EMERGENCY_KEYWORDS = [
  "lift stuck",
  "stuck in lift",
  "elevator stuck",
  "short circuit",
  "spark",
  "fire",
  "smoke",
  "gas leak",
  "gas smell",
  "flooding",
  "burst pipe",
  "trapped",
  "electric shock",
  "emergency",
  "urgent",
];

const HIGH_KEYWORDS = [
  "no water",
  "water cut",
  "lift not working",
  "elevator down",
  "power cut",
  "blackout",
  "overflow",
  "sewage",
  "gate broken",
  "cctv down",
  "leakage",
];

function extractWingAndFlat(text: string): { wing: string | null; flatNumber: string | null } {
  // Matches patterns like "B-402", "B 402", "Wing B Flat 402", "Flat A-101"
  const hyphenMatch = text.match(/\b([A-Da-d])\s*[-/]\s*(\d{2,4})\b/);
  if (hyphenMatch) {
    return { wing: hyphenMatch[1].toUpperCase(), flatNumber: hyphenMatch[2] };
  }
  const wingFlatMatch = text.match(
    /\bwing\s*[-:]?\s*([A-Da-d])\b.*?\b(?:flat|room|no\.?)\s*[-:]?\s*(\d{2,4})\b/i,
  );
  if (wingFlatMatch) {
    return { wing: wingFlatMatch[1].toUpperCase(), flatNumber: wingFlatMatch[2] };
  }
  return { wing: null, flatNumber: null };
}

export function fallbackClassify(input: {
  subject: string;
  description: string;
  wing?: string | null;
  flatNumber?: string | null;
}): ClassificationResult & { confident: boolean } {
  const combined = `${input.subject} ${input.description}`.toLowerCase();
  const extracted = extractWingAndFlat(`${input.subject} ${input.description}`);

  let category: TicketCategory = "general";
  let matchedRule = true;

  if (/\b(water|pipe|tap|leak|leakage|drain|tank|plumber|flush|bathroom|sink)\b/.test(combined)) {
    category = "plumbing";
  } else if (/\b(light|fan|mcb|lift|elevator|generator|power|wire|switch|short circuit|electric|intercom)\b/.test(combined)) {
    category = "electrical";
  } else if (/\b(garbage|trash|waste|clean|sweeping|corridor|dustbin|pest|cockroach|housekeeping)\b/.test(combined)) {
    category = "cleaning_waste";
  } else if (/\b(gate|cctv|security|guard|parking|car|bike|visitor|sticker|vehicle)\b/.test(combined)) {
    category = "security_parking";
  } else if (
    /\b(door|window|glass|tile|tiles|wall|ceiling|plaster|carpenter|wood|furniture|lock|handle|hinge|grill|paint|seepage|crack|cracked|damage|damaged|broken|repair)\b/.test(
      combined,
    )
  ) {
    category = "general";
  } else if (/\b(bill|maintenance bill|maintenance fee|maintenance charge|noc|rule|rules|timing|timings|fee|upi|payment|shifting|renovation)\b/.test(combined)) {
    category = "billing_rules";
  } else {
    matchedRule = false;
  }

  let priority: TicketPriority = "medium";
  if (EMERGENCY_KEYWORDS.some((kw) => combined.includes(kw))) {
    priority = "emergency";
  } else if (HIGH_KEYWORDS.some((kw) => combined.includes(kw))) {
    priority = "high";
  } else if (/\b(timing|timings|rule|rules|fee|how to|what is|when is|receipt)\b/.test(combined)) {
    priority = "low";
  }

  // Info query if asking a question about rules/timings/billing and NOT reporting broken/repair/leak/stuck
  const hasQuestionCue =
    combined.includes("?") ||
    /\b(what|when|how|timing|timings|rule|rules|fee|allowed|charges|contact)\b/.test(combined);
  const hasRepairCue =
    /\b(broken|leak|leaking|stuck|not working|damaged|repair|fix|complaint|spark|smell|blocked|dispute)\b/.test(
      combined,
    );
  const isInfoQuery = hasQuestionCue && !hasRepairCue && priority !== "emergency";

  return {
    category,
    priority,
    wing: input.wing || extracted.wing,
    flatNumber: input.flatNumber || extracted.flatNumber,
    isInfoQuery,
    shortSummary: input.subject.slice(0, 120),
    confident: matchedRule || priority === "emergency",
  };
}

export async function classifyTicket(input: {
  subject: string;
  description: string;
  wing?: string | null;
  flatNumber?: string | null;
}): Promise<ClassificationResult> {
  const { confident, ...fallback } = fallbackClassify(input);

  // Use local deterministic classification when clear keywords match; reserve Gemini API calls for ambiguous inputs.
  if (confident) {
    return fallback;
  }

  const kb = getKnowledgeBase();

  const prompt = `
You are the AI intake classifier for a housing society management system (SocietyCare).
Analyze the resident's message and return ONLY valid JSON with these fields:
{
  "category": one of ${JSON.stringify(TICKET_CATEGORIES)},
  "priority": one of ${JSON.stringify(TICKET_PRIORITIES)},
  "wing": string or null (extract wing letter like "A", "B", "C", "D" if mentioned, otherwise null),
  "flatNumber": string or null (extract flat number like "402" if mentioned, otherwise null),
  "isInfoQuery": boolean (true ONLY if the resident is asking a general question about society rules, timings, billing, or procedures answered by the Knowledge Base; false if they are reporting a physical issue, repair, dispute, or emergency),
  "shortSummary": string (max 15 words summarizing the issue)
}

Priority rules:
- "emergency": life/safety hazard, lift stuck with person inside, fire, smoke, gas smell, short circuit/sparks, major flooding/burst pipe.
- "high": no water in flat/wing, lift breakdown, power outage, main gate/security failure, active leakage.
- "medium": normal plumbing/electrical/cleaning/parking/carpentry/civil repair or breakage complaint.
- "low": general questions, rule inquiries, minor cosmetic issues.

Category guidance:
- "general": doors, windows, locks, tiles, walls, seepage, furniture, carpentry, masonry, or any physical breakage/damage not covered by plumbing/electrical/cleaning/security.
- "billing_rules": maintenance bills, UPI/payment, NOC, society rules, timings.

Knowledge Base reference:
${kb}

Resident input:
Existing Wing: ${input.wing || "unknown"}
Existing Flat: ${input.flatNumber || "unknown"}
Subject: ${input.subject}
Description: ${input.description}
`;

  const aiResult = await generateAiJson<Partial<ClassificationResult>>(prompt);

  if (!aiResult) return fallback;

  const validCategory = TICKET_CATEGORIES.includes(aiResult.category as TicketCategory)
    ? (aiResult.category as TicketCategory)
    : fallback.category;

  const validPriority = TICKET_PRIORITIES.includes(aiResult.priority as TicketPriority)
    ? (aiResult.priority as TicketPriority)
    : fallback.priority;

  return {
    category: validCategory,
    priority: validPriority,
    wing: input.wing || aiResult.wing?.toUpperCase() || fallback.wing,
    flatNumber: input.flatNumber || aiResult.flatNumber || fallback.flatNumber,
    isInfoQuery:
      typeof aiResult.isInfoQuery === "boolean" && validPriority !== "emergency"
        ? aiResult.isInfoQuery
        : fallback.isInfoQuery,
    shortSummary: aiResult.shortSummary || fallback.shortSummary,
  };
}
