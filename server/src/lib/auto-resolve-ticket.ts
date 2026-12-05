import { CATEGORY_META, type TicketCategory } from "@societycare/core";
import { generateAiText, getKnowledgeBase } from "./ai.js";
import { classifyTicket } from "./classify-ticket.js";
import { env } from "./env.js";
import { prisma } from "./prisma.js";
import { sendEmail } from "./send-email.js";

const DEFAULT_KB_FALLBACK =
  "Please refer to the Greenwood Residency CHS Society Office (10 AM – 6 PM) or Gate Security (+91-98765-00001) for further details on this society policy.";

function matchStandardKbAnswer(question: string): string | null {
  const q = question.toLowerCase();
  if (q.includes("water") || q.includes("tank")) {
    return "Water Supply Timings: Morning 6:30 AM – 9:30 AM and Evening 6:00 PM – 8:30 PM daily. Overhead tank cleaning happens on the 1st Sunday of every month (11:00 AM – 3:00 PM).";
  }
  if (q.includes("parking") || q.includes("guest") || q.includes("visitor") || q.includes("sticker")) {
    return "Parking Rules: Each flat gets 1 four-wheeler and 2 two-wheeler slots (RFID stickers available at Society Office, 10 AM – 6 PM). Visitor parking near Gate 2 is allowed up to 6 hours; overnight guests need Gate 1 security approval.";
  }
  if (q.includes("bill") || q.includes("payment") || q.includes("upi") || q.includes("fee")) {
    return "Maintenance Billing: Bills are generated on the 1st of every month and due by the 10th (₹100/week late fee after 10th). You can pay via UPI (societycare@upi), NEFT/IMPS, or cheque at the Society Office.";
  }
  if (q.includes("garbage") || q.includes("waste") || q.includes("clean")) {
    return "Garbage Collection: Door-to-door pickup runs daily from 8:00 AM – 10:30 AM. Please segregate Dry Waste (Blue bin) and Wet Waste (Green bin).";
  }
  if (q.includes("shift") || q.includes("moving") || q.includes("noc") || q.includes("renovation")) {
    return "Shifting & Renovation Rules: Shifting is allowed 9:00 AM – 7:00 PM using the service lift only (inform Secretary 48 hrs prior; ₹5,000 refundable deposit). Loud renovation work is allowed Mon–Sat, 10:00 AM – 1:30 PM & 3:30 PM – 6:30 PM.";
  }
  return null;
}

async function generateKbReply(subject: string, description: string): Promise<string> {
  // Answer common society policies locally (0 AI API calls); reserve Gemini for unlisted questions.
  const localAnswer = matchStandardKbAnswer(`${subject} ${description}`);
  if (localAnswer) {
    return localAnswer;
  }

  const kb = getKnowledgeBase();
  const aiAnswer = await generateAiText(`
You are the helpful SocietyCare assistant for ${env.SOCIETY_NAME}.
Answer the resident's question strictly using the Society Knowledge Base below. Be concise, polite, and clear (3-5 lines). If the Knowledge Base does not cover it, say you are forwarding it to the Society Office.

Knowledge Base:
${kb}

Resident Question:
Subject: ${subject}
Details: ${description}
`);
  return aiAnswer || DEFAULT_KB_FALLBACK;
}

async function pickStaffForCategory(category: TicketCategory) {
  const dept = CATEGORY_META[category].department;
  if (!dept) return null;

  const staffList = await prisma.user.findMany({
    where: { department: dept },
    include: {
      _count: {
        select: {
          assignedTickets: {
            where: { status: { in: ["open", "in_progress"] } },
          },
        },
      },
    },
  });

  if (staffList.length === 0) return null;
  // Assign to technician with the fewest open complaints
  staffList.sort((a: any, b: any) => (a._count?.assignedTickets ?? 0) - (b._count?.assignedTickets ?? 0));
  return staffList[0];
}

export async function processComplaintWithAi(ticketId: string): Promise<void> {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) return;

  const classification = await classifyTicket({
    subject: ticket.subject,
    description: ticket.description,
    wing: ticket.wing,
    flatNumber: ticket.flatNumber,
  });

  const flatLabel =
    [classification.wing, classification.flatNumber].filter(Boolean).join("-") ||
    "Unspecified Flat";

  // Branch 1: EMERGENCY
  if (classification.priority === "emergency") {
    const staff = await pickStaffForCategory(classification.category);

    await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        category: classification.category,
        priority: "emergency",
        wing: classification.wing,
        flatNumber: classification.flatNumber,
        aiSummary: classification.shortSummary,
        aiAction: "emergency_alert",
        assignedToId: staff?.id ?? null,
      },
    });

    const alertMsg = `🚨 EMERGENCY ALERT logged for Complaint #${ticket.ticketNumber} (${flatLabel}). Category: ${CATEGORY_META[classification.category].label}. ${staff ? `Dispatched to ${staff.name}.` : "Society Secretary & Security alerted immediately."}`;

    await prisma.reply.create({
      data: {
        ticketId: ticket.id,
        authorType: "ai",
        authorName: "SocietyCare AI",
        body: alertMsg,
      },
    });

    // Notify resident
    await sendEmail({
      to: ticket.residentEmail,
      subject: `🚨 [URGENT] Complaint #${ticket.ticketNumber} Received — ${env.SOCIETY_NAME}`,
      text: `Dear ${ticket.residentName},\n\nWe have marked your complaint #${ticket.ticketNumber} (${flatLabel}) as EMERGENCY priority and alerted the Society Secretary and on-duty staff immediately.\n\nIssue: ${ticket.subject}\n\nFor immediate assistance, please also call Gate Security (24x7): +91-98765-00001.\n\n— ${env.SOCIETY_NAME}`,
      inReplyTo: ticket.emailMessageId,
      references: ticket.emailThreadId,
    });

    // Alert Admin(s)
    const admins = await prisma.user.findMany({
      where: { role: "admin" },
      select: { email: true },
    });
    const alertRecipients = new Set<string>(admins.map((a: any) => a.email));
    if (env.ADMIN_ALERT_EMAIL) alertRecipients.add(env.ADMIN_ALERT_EMAIL);

    for (const adminEmail of alertRecipients) {
      await sendEmail({
        to: adminEmail,
        subject: `🚨 EMERGENCY Complaint #${ticket.ticketNumber} (${flatLabel}): ${ticket.subject}`,
        text: `Emergency reported by ${ticket.residentName} (${flatLabel}, ${ticket.residentEmail}):\n\n${ticket.description}\n\nAI Summary: ${classification.shortSummary}\nAssigned Staff: ${staff?.name || "Unassigned"}`,
      });
    }
    return;
  }

  // Branch 2: Info / Rule / Billing Query -> Auto-resolve via Knowledge Base
  if (classification.isInfoQuery) {
    const answer = await generateKbReply(ticket.subject, ticket.description);

    await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        category: classification.category,
        priority: classification.priority,
        wing: classification.wing,
        flatNumber: classification.flatNumber,
        status: "resolved",
        resolvedAt: new Date(),
        aiSummary: classification.shortSummary,
        aiAction: "auto_resolved",
      },
    });

    await prisma.reply.create({
      data: {
        ticketId: ticket.id,
        authorType: "ai",
        authorName: "SocietyCare AI (Knowledge Base)",
        body: answer,
      },
    });

    await sendEmail({
      to: ticket.residentEmail,
      subject: `Re: [#${ticket.ticketNumber}] ${ticket.subject} — ${env.SOCIETY_NAME}`,
      text: `Dear ${ticket.residentName},\n\nHere is the information for your query (#${ticket.ticketNumber}, ${flatLabel}):\n\n${answer}\n\nThis ticket has been marked as Resolved. If you still need help, simply reply to this email.\n\n— ${env.SOCIETY_NAME}`,
      inReplyTo: ticket.emailMessageId,
      references: ticket.emailThreadId,
    });
    return;
  }

  // Branch 3: Physical maintenance / complaint -> Keep open, assign department technician, confirm
  const staff = await pickStaffForCategory(classification.category);
  const deptLabel = CATEGORY_META[classification.category].departmentLabel;

  await prisma.ticket.update({
    where: { id: ticket.id },
    data: {
      category: classification.category,
      priority: classification.priority,
      wing: classification.wing,
      flatNumber: classification.flatNumber,
      status: "open",
      aiSummary: classification.shortSummary,
      aiAction: "assigned_staff",
      assignedToId: staff?.id ?? null,
    },
  });

  const confirmMsg = staff
    ? `Complaint #${ticket.ticketNumber} registered for ${flatLabel}. Category: ${CATEGORY_META[classification.category].label}. Assigned to ${staff.name} (${deptLabel}).`
    : `Complaint #${ticket.ticketNumber} registered for ${flatLabel}. Routed to ${deptLabel} queue.`;

  await prisma.reply.create({
    data: {
      ticketId: ticket.id,
      authorType: "ai",
      authorName: "SocietyCare AI",
      body: confirmMsg,
    },
  });

  await sendEmail({
    to: ticket.residentEmail,
    subject: `[#${ticket.ticketNumber}] Complaint Registered (${flatLabel}) — ${env.SOCIETY_NAME}`,
    text: `Dear ${ticket.residentName},\n\n${confirmMsg}\n\nPriority: ${classification.priority.toUpperCase()}\nYou can track live updates anytime on our SocietyCare portal using Complaint ID #${ticket.ticketNumber} and your email.\n\n— ${env.SOCIETY_NAME}`,
    inReplyTo: ticket.emailMessageId,
    references: ticket.emailThreadId,
  });

  if (
    env.ADMIN_ALERT_EMAIL &&
    env.ADMIN_ALERT_EMAIL.toLowerCase() !== ticket.residentEmail.toLowerCase()
  ) {
    await sendEmail({
      to: env.ADMIN_ALERT_EMAIL,
      subject: `📋 New Complaint #${ticket.ticketNumber} (${flatLabel}) — ${ticket.subject}`,
      text: `New complaint submitted by ${ticket.residentName} (${ticket.residentEmail}, ${flatLabel}):\n\n${ticket.description}\n\nCategory: ${CATEGORY_META[classification.category].label}\nPriority: ${classification.priority.toUpperCase()}\nAssigned To: ${staff?.name || "Unassigned"}`,
    });
  }
}
