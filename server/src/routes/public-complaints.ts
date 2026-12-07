import { Router } from "express";
import {
  publicComplaintSchema,
  publicReplySchema,
  trackComplaintSchema,
} from "@societycare/core";
import { env } from "../lib/env.js";
import { prisma } from "../lib/prisma.js";
import { enqueueComplaintProcessing } from "../lib/queue.js";
import { sendEmail } from "../lib/send-email.js";

export const publicComplaintsRouter = Router();

// Public info for /report page
publicComplaintsRouter.get("/info", (_req, res) => {
  res.json({
    societyName: env.SOCIETY_NAME,
  });
});

// Resident submits a complaint without logging in
publicComplaintsRouter.post("/", async (req, res, next) => {
  try {
    const parsed = publicComplaintSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || "Invalid complaint data",
        issues: parsed.error.issues,
      });
      return;
    }

    const { residentName, residentEmail, wing, flatNumber, subject, description } =
      parsed.data;

    const ticket = await prisma.ticket.create({
      data: {
        residentName,
        residentEmail: residentEmail.toLowerCase(),
        wing,
        flatNumber,
        subject,
        description,
        source: "web",
      },
    });

    // Queue AI classification + auto-resolve / auto-assign / emergency alert
    await enqueueComplaintProcessing(ticket.id);

    res.status(201).json({
      message: "Complaint registered! Our smart assistant is processing it.",
      ticket: {
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        wing: ticket.wing,
        flatNumber: ticket.flatNumber,
        status: ticket.status,
      },
    });
  } catch (err) {
    next(err);
  }
});

function serializeTrackedTicket(ticket: any) {
  return {
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
    subject: ticket.subject,
    description: ticket.description,
    residentName: ticket.residentName,
    wing: ticket.wing,
    flatNumber: ticket.flatNumber,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    aiAction: ticket.aiAction,
    assignedTo: ticket.assignedTo,
    createdAt: ticket.createdAt,
    resolvedAt: ticket.resolvedAt,
    replies: ticket.replies,
  };
}

// Resident tracks complaint(s) by Registered Email (and optional Complaint ID)
publicComplaintsRouter.get("/track", async (req, res, next) => {
  try {
    const parsed = trackComplaintSchema.safeParse({
      ticketNumber: req.query.ticketNumber,
      email: req.query.email,
    });

    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || "Valid Registered Email is required",
      });
      return;
    }

    const where: any = {
      residentEmail: parsed.data.email.toLowerCase(),
    };
    if (parsed.data.ticketNumber !== undefined) {
      where.ticketNumber = parsed.data.ticketNumber;
    }

    const matched = await prisma.ticket.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        assignedTo: {
          select: { name: true, department: true },
        },
        replies: {
          where: { isInternal: false },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            authorType: true,
            authorName: true,
            body: true,
            createdAt: true,
          },
        },
      },
    });

    if (matched.length === 0) {
      res.status(404).json({
        error:
          parsed.data.ticketNumber !== undefined
            ? "No matching complaint found for that Complaint ID and Email."
            : "No complaints found for that registered email.",
      });
      return;
    }

    const serialized = matched.map((t: any) => serializeTrackedTicket(t));
    res.json({
      ticket: serialized[0],
      tickets: serialized,
    });
  } catch (err) {
    next(err);
  }
});

// Resident adds a follow-up reply or reopens a resolved complaint (verified by ticketNumber + email)
publicComplaintsRouter.post("/reply", async (req, res, next) => {
  try {
    const parsed = publicReplySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || "Invalid reply data",
      });
      return;
    }

    const { ticketNumber, email, body, reopen } = parsed.data;
    const ticket = await prisma.ticket.findFirst({
      where: {
        ticketNumber,
        residentEmail: email.toLowerCase(),
      },
      include: {
        assignedTo: { select: { email: true, name: true } },
      },
    });

    if (!ticket) {
      res.status(404).json({
        error: "No matching complaint found for that Complaint ID and Email.",
      });
      return;
    }

    const shouldReopen =
      reopen && (ticket.status === "resolved" || ticket.status === "closed");

    const reply = await prisma.reply.create({
      data: {
        ticketId: ticket.id,
        authorType: "resident",
        authorName: ticket.residentName,
        body: shouldReopen ? `${body}\n\n[Complaint reopened by resident]` : body,
        isInternal: false,
      },
      select: {
        id: true,
        authorType: true,
        authorName: true,
        body: true,
        createdAt: true,
      },
    });

    let nextStatus = ticket.status;
    let nextResolvedAt = ticket.resolvedAt;
    if (shouldReopen) {
      const updated = await prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: "open", resolvedAt: null },
        select: { status: true, resolvedAt: true },
      });
      nextStatus = updated.status;
      nextResolvedAt = updated.resolvedAt;
    }

    const recipients = new Set<string>();
    if (ticket.assignedTo?.email) recipients.add(ticket.assignedTo.email);
    if (env.ADMIN_ALERT_EMAIL) recipients.add(env.ADMIN_ALERT_EMAIL);

    const flatLabel =
      [ticket.wing, ticket.flatNumber].filter(Boolean).join("-") || "Unspecified Flat";
    for (const staffEmail of recipients) {
      await sendEmail({
        to: staffEmail,
        subject: `${shouldReopen ? "🔄 [REOPENED] " : "💬 "}[#${ticket.ticketNumber}] Resident Update (${flatLabel}) — ${ticket.subject}`,
        text: `${ticket.residentName} (${flatLabel}) ${shouldReopen ? "reopened" : "replied to"} Complaint #${ticket.ticketNumber}:\n\n${body}\n\n— ${env.SOCIETY_NAME}`,
      });
    }

    res.status(201).json({
      reply,
      status: nextStatus,
      resolvedAt: nextResolvedAt,
    });
  } catch (err) {
    next(err);
  }
});
