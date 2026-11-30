import { Router } from "express";
import { TICKET_CATEGORIES } from "@societycare/core";
import { env } from "../lib/env.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

export const analyticsRouter = Router();

analyticsRouter.use(requireAuth);

analyticsRouter.get("/", async (req, res, next) => {
  try {
    const user = req.currentUser!;
    const scopeWhere = user.role === "admin" ? {} : { assignedToId: user.id };

    const tickets = await prisma.ticket.findMany({
      where: scopeWhere,
      select: {
        id: true,
        ticketNumber: true,
        subject: true,
        wing: true,
        flatNumber: true,
        category: true,
        priority: true,
        status: true,
        aiAction: true,
        createdAt: true,
      },
    });

    const total = tickets.length;
    const openCount = tickets.filter((t: any) => t.status === "open").length;
    const inProgressCount = tickets.filter((t: any) => t.status === "in_progress").length;
    const resolvedCount = tickets.filter(
      (t: any) => t.status === "resolved" || t.status === "closed",
    ).length;
    const aiAutoResolvedCount = tickets.filter((t: any) => t.aiAction === "auto_resolved").length;

    const emergencyTickets = tickets.filter(
      (t: any) => t.priority === "emergency" && t.status !== "resolved" && t.status !== "closed",
    );

    const byCategory = (TICKET_CATEGORIES as readonly string[]).map((cat: string) => ({
      category: cat,
      count: tickets.filter((t: any) => t.category === cat).length,
    }));

    const wingMap = new Map<string, { wing: string; total: number; pending: number }>();
    for (const t of tickets as any[]) {
      const w = t.wing || "Other";
      const current = wingMap.get(w) || { wing: w, total: 0, pending: 0 };
      current.total += 1;
      if (t.status === "open" || t.status === "in_progress") {
        current.pending += 1;
      }
      wingMap.set(w, current);
    }

    const byWing = Array.from(wingMap.values()).sort((a, b) => a.wing.localeCompare(b.wing));

    res.json({
      societyName: env.SOCIETY_NAME,
      summary: {
        total,
        open: openCount,
        inProgress: inProgressCount,
        resolved: resolvedCount,
        pending: openCount + inProgressCount,
        aiAutoResolved: aiAutoResolvedCount,
        activeEmergencies: emergencyTickets.length,
      },
      emergencyTickets,
      byCategory,
      byWing,
    });
  } catch (err) {
    next(err);
  }
});
