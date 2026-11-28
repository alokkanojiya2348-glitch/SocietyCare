import { Router } from "express";
import { createStaffSchema, updateStaffSchema } from "@societycare/core";
import { auth } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

export const usersRouter = Router();

usersRouter.use(requireAuth);

// List staff (Admin sees full management view; agents can see technician list for context)
usersRouter.get("/", async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        createdAt: true,
        _count: {
          select: {
            assignedTickets: {
              where: { status: { in: ["open", "in_progress"] } },
            },
          },
        },
      },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// Create new Maintenance Staff / Admin (Admin only)
usersRouter.post("/", requireAdmin, async (req, res, next) => {
  try {
    const parsed = createStaffSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid staff data" });
      return;
    }

    const { name, email, password, role, department } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      res.status(409).json({ error: "A staff member with this email already exists." });
      return;
    }

    const created = await auth.api.signUpEmail({
      body: {
        name,
        email: normalizedEmail,
        password,
      },
    });

    const user = await prisma.user.update({
      where: { id: created.user.id },
      data: {
        role,
        department: department ?? null,
        emailVerified: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        createdAt: true,
      },
    });

    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

// Update staff role or department (Admin only)
usersRouter.patch("/:id", requireAdmin, async (req, res, next) => {
  try {
    const parsed = updateStaffSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid update" });
      return;
    }

    const id = String(req.params.id);
    const user = await prisma.user.update({
      where: { id },
      data: parsed.data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        createdAt: true,
      },
    });

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// Delete staff member (Admin only, cannot delete self or any admin user)
usersRouter.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (id === req.currentUser!.id) {
      res.status(400).json({ error: "You cannot delete your own account." });
      return;
    }

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, name: true },
    });

    if (!targetUser) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    if (targetUser.role === "admin") {
      res.status(403).json({ error: "Admin accounts cannot be removed." });
      return;
    }

    await prisma.user.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
