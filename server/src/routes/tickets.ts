import { Router } from "express";
import {
  createReplySchema,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  updateTicketSchema,
} from "@societycare/core";
import type { Prisma } from "@prisma/client";
import { polishStaffReply, summarizeTicketThread } from "../lib/ai.js";
import { env } from "../lib/env.js";
import { isImapConfigured, syncGmailInbox } from "../lib/gmail-sync.js";
import { prisma } from "../lib/prisma.js";
import { sendEmail } from "../lib/send-email.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

export const ticketsRouter = Router();

ticketsRouter.use(requireAuth);

// List complaints with role-based scoping & filters
ticketsRouter.get("/", async (req, res, next) => {
  try {
    const user = req.currentUser!;
    const { status, category, priority, wing, search } = req.query as Record<
      string,
      string | undefined
    >;

    const where: any = {};

    // Maintenance staff (agent) only sees their assigned complaints
    if (user.role !== "admin") {
      where.assignedToId = user.id;
    }

    if (status && TICKET_STATUSES.includes(status as (typeof TICKET_STATUSES)[number])) {
      where.status = status as (typeof TICKET_STATUSES)[number];
    }
    if (
      category &&
      TICKET_CATEGORIES.includes(category as (typeof TICKET_CATEGORIES)[number])
    ) {
      where.category = category as (typeof TICKET_CATEGORIES)[number];
    }
    if (
      priority &&
      TICKET_PRIORITIES.includes(priority as (typeof TICKET_PRIORITIES)[number])
    ) {
      where.priority = priority as (typeof TICKET_PRIORITIES)[number];
    }
    if (wing && wing !== "all") {
      where.wing = wing.toUpperCase();
    }
    if (search?.trim()) {
      const q = search.trim();
      const num = Number(q.replace(/^#/, ""));
      where.OR = [
        { subject: { contains: q, mode: "insensitive" } },
        { residentName: { contains: q, mode: "insensitive" } },
        { flatNumber: { contains: q, mode: "insensitive" } },
        ...(Number.isInteger(num) && num > 0 ? [{ ticketNumber: num }] : []),
      ];
    }

    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        assignedTo: { select: { id: true, name: true, department: true } },
        _count: { select: { replies: true } },
      },
      orderBy: [{ createdAt: "desc" }],
    });

    // Put active emergencies at the top while keeping chronological order otherwise
    tickets.sort((a: any, b: any) => {
      const aUrgent = a.priority === "emergency" && a.status !== "resolved" && a.status !== "closed";
      const bUrgent = b.priority === "emergency" && b.status !== "resolved" && b.status !== "closed";
      if (aUrgent !== bUrgent) return aUrgent ? -1 : 1;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    res.json({ tickets });
  } catch (err) {
    next(err);
  }
});

// Trigger manual Gmail IMAP sync (Admin only)
ticketsRouter.post("/sync-email", requireAdmin, async (_req, res, next) => {
  try {
    if (!isImapConfigured()) {
      res.status(400).json({
        error: "Gmail IMAP is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env.",
      });
      return;
    }
    const result = await syncGmailInbox();
    res.json({ message: `Synced ${result.processed} new email(s).`, ...result });
  } catch (err) {
    next(err);
  }
});

// Get single complaint detail + replies
ticketsRouter.get("/:id", async (req, res, next) => {
  try {
    const user = req.currentUser!;
    const ticket = await prisma.ticket.findUnique({
      where: { id: req.params.id },
      include: {
        assignedTo: { select: { id: true, name: true, email: true, department: true } },
        replies: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!ticket) {
      res.status(404).json({ error: "Complaint not found" });
      return;
    }

    if (user.role !== "admin" && ticket.assignedToId !== user.id) {
      res.status(403).json({ error: "You can only view complaints assigned to you." });
      return;
    }

    res.json({ ticket });
  } catch (err) {
    next(err);
  }
});

// Update complaint fields (status, priority, category, wing/flat, assignment)
ticketsRouter.patch("/:id", async (req, res, next) => {
  try {
    const user = req.currentUser!;
    const existing = await prisma.ticket.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: "Complaint not found" });
      return;
    }

    if (user.role !== "admin" && existing.assignedToId !== user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const parsed = updateTicketSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid update payload" });
      return;
    }

    const data = parsed.data;
    // Only admins can reassign tickets to other technicians
    if (data.assignedToId !== undefined && user.role !== "admin") {
      res.status(403).json({ error: "Only Society Admin can reassign complaints." });
      return;
    }

    const resolvedAt =
      data.status === "resolved" || data.status === "closed"
        ? existing.resolvedAt || new Date()
        : data.status === "open" || data.status === "in_progress"
          ? null
          : existing.resolvedAt;

    let updated = await prisma.ticket.update({
      where: { id: existing.id },
      data: {
        ...data,
        resolvedAt,
      },
      include: {
        assignedTo: { select: { id: true, name: true, email: true, department: true } },
        replies: { orderBy: { createdAt: "asc" } },
      },
    });

    if (data.status && data.status !== existing.status) {
      const flatLabel =
        [updated.wing, updated.flatNumber].filter(Boolean).join("-") || "your flat";

      if (data.status === "resolved" || data.status === "closed") {
        const statusWord = data.status === "resolved" ? "Resolved" : "Closed";
        const systemMsg = `Complaint #${updated.ticketNumber} marked as ${statusWord} by ${user.name}.`;

        await prisma.reply.create({
          data: {
            ticketId: updated.id,
            authorId: user.id,
            authorType: "system",
            authorName: user.name,
            body: systemMsg,
          },
        });

        await sendEmail({
          to: updated.residentEmail,
          subject: `✅ [#${updated.ticketNumber}] Complaint ${statusWord} (${flatLabel}) — ${env.SOCIETY_NAME}`,
          text: `Dear ${updated.residentName},\n\nGood news! Your complaint #${updated.ticketNumber} (${flatLabel}) regarding "${updated.subject}" has been marked as ${statusWord.toUpperCase()} by ${user.name}.\n\nIf you still face any issue, simply reply to this email or check your status on SocietyCare.\n\n— ${env.SOCIETY_NAME}`,
          inReplyTo: updated.emailMessageId,
          references: updated.emailThreadId,
        });
      } else if (data.status === "in_progress") {
        const systemMsg = `Work started on Complaint #${updated.ticketNumber} (status updated to In Progress by ${user.name}).`;

        await prisma.reply.create({
          data: {
            ticketId: updated.id,
            authorId: user.id,
            authorType: "system",
            authorName: user.name,
            body: systemMsg,
          },
        });

        await sendEmail({
          to: updated.residentEmail,
          subject: `🔧 [#${updated.ticketNumber}] Work In Progress (${flatLabel}) — ${env.SOCIETY_NAME}`,
          text: `Dear ${updated.residentName},\n\nUpdate on your complaint #${updated.ticketNumber} (${flatLabel}) regarding "${updated.subject}": our team has started working on it (status: In Progress).\n\n— ${env.SOCIETY_NAME}`,
          inReplyTo: updated.emailMessageId,
          references: updated.emailThreadId,
        });
      }

      updated = (await prisma.ticket.findUnique({
        where: { id: updated.id },
        include: {
          assignedTo: { select: { id: true, name: true, email: true, department: true } },
          replies: { orderBy: { createdAt: "asc" } },
        },
      }))!;
    }

    res.json({ ticket: updated });
  } catch (err) {
    next(err);
  }
});

// Add reply (and email resident if not internal note)
ticketsRouter.post("/:id/replies", async (req, res, next) => {
  try {
    const user = req.currentUser!;
    const ticket = await prisma.ticket.findUnique({ where: { id: req.params.id } });
    if (!ticket) {
      res.status(404).json({ error: "Complaint not found" });
      return;
    }

    if (user.role !== "admin" && ticket.assignedToId !== user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const parsed = createReplySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid reply" });
      return;
    }

    const reply = await prisma.reply.create({
      data: {
        ticketId: ticket.id,
        authorId: user.id,
        authorType: "staff",
        authorName: user.name,
        body: parsed.data.body,
        isInternal: parsed.data.isInternal,
      },
    });

    if (!parsed.data.isInternal) {
      const flatLabel =
        [ticket.wing, ticket.flatNumber].filter(Boolean).join("-") || "your flat";
      await sendEmail({
        to: ticket.residentEmail,
        subject: `Re: [#${ticket.ticketNumber}] ${ticket.subject} — ${env.SOCIETY_NAME}`,
        text: `Dear ${ticket.residentName},\n\nUpdate on Complaint #${ticket.ticketNumber} (${flatLabel}) from ${user.name}:\n\n${parsed.data.body}\n\n— ${env.SOCIETY_NAME}`,
        inReplyTo: ticket.emailMessageId,
        references: ticket.emailThreadId,
      });
    }

    res.status(201).json({ reply });
  } catch (err) {
    next(err);
  }
});

// AI Summarize endpoint
ticketsRouter.post("/:id/summarize", async (req, res, next) => {
  try {
    const user = req.currentUser!;
    const ticket = await prisma.ticket.findUnique({
      where: { id: req.params.id },
      include: { replies: { orderBy: { createdAt: "asc" } } },
    });

    if (!ticket) {
      res.status(404).json({ error: "Complaint not found" });
      return;
    }
    if (user.role !== "admin" && ticket.assignedToId !== user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const summary = await summarizeTicketThread({
      ticketNumber: ticket.ticketNumber,
      subject: ticket.subject,
      description: ticket.description,
      wing: ticket.wing,
      flatNumber: ticket.flatNumber,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status,
      replies: (ticket.replies as any[]).map((r: any) => ({
        authorName: r.authorName,
        authorType: r.authorType,
        body: r.body,
      })),
    });

    await prisma.ticket.update({
      where: { id: ticket.id },
      data: { aiSummary: summary },
    });

    res.json({ summary });
  } catch (err) {
    next(err);
  }
});

// AI Polish Reply endpoint
ticketsRouter.post("/:id/polish-reply", async (req, res, next) => {
  try {
    const user = req.currentUser!;
    const ticket = await prisma.ticket.findUnique({ where: { id: req.params.id } });
    if (!ticket) {
      res.status(404).json({ error: "Complaint not found" });
      return;
    }
    if (user.role !== "admin" && ticket.assignedToId !== user.id) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const draft = typeof req.body?.draft === "string" ? req.body.draft.trim() : "";

    const polished = await polishStaffReply({
      draft,
      residentName: ticket.residentName,
      ticketNumber: ticket.ticketNumber,
      subject: ticket.subject,
      status: ticket.status,
      wing: ticket.wing,
      flatNumber: ticket.flatNumber,
    });

    res.json({ polished });
  } catch (err) {
    next(err);
  }
});
