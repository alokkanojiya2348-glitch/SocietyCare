import { Router } from "express";
import { publicComplaintSchema, trackComplaintSchema } from "@societycare/core";
import { env } from "../lib/env.js";
import { prisma } from "../lib/prisma.js";
import { enqueueComplaintProcessing } from "../lib/queue.js";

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

// Resident tracks complaint status by ID + Email
publicComplaintsRouter.get("/track", async (req, res, next) => {
  try {
    const parsed = trackComplaintSchema.safeParse({
      ticketNumber: req.query.ticketNumber,
      email: req.query.email,
    });

    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || "Valid Complaint ID and Email are required",
      });
      return;
    }

    const ticket = await prisma.ticket.findFirst({
      where: {
        ticketNumber: parsed.data.ticketNumber,
        residentEmail: parsed.data.email.toLowerCase(),
      },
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

    if (!ticket) {
      res.status(404).json({
        error: "No matching complaint found for that Complaint ID and Email.",
      });
      return;
    }

    res.json({
      ticket: {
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
      },
    });
  } catch (err) {
    next(err);
  }
});
