import { auth } from "./lib/auth.js";
import { prisma } from "./lib/prisma.js";

interface SeedUser {
  name: string;
  email: string;
  password: string;
  role: "admin" | "agent";
  department: string | null;
}

const DEMO_USERS: SeedUser[] = [
  {
    name: "Alok",
    email: "admin@societycare.local",
    password: "password123",
    role: "admin",
    department: null,
  },
  {
    name: "Ramesh Kumar (Plumber)",
    email: "plumber@societycare.local",
    password: "password123",
    role: "agent",
    department: "plumbing",
  },
  {
    name: "Suresh Verma (Electrician)",
    email: "electrician@societycare.local",
    password: "password123",
    role: "agent",
    department: "electrical",
  },
  {
    name: "Mahesh Patil (Housekeeping)",
    email: "cleaning@societycare.local",
    password: "password123",
    role: "agent",
    department: "cleaning_waste",
  },
  {
    name: "Vikram Singh (Security)",
    email: "security@societycare.local",
    password: "password123",
    role: "agent",
    department: "security_parking",
  },
  {
    name: "Manoj Tiwari (Handyman / Carpenter)",
    email: "maintenance@societycare.local",
    password: "password123",
    role: "agent",
    department: "general",
  },
];

async function ensureUser(u: SeedUser) {
  const existing = await prisma.user.findUnique({ where: { email: u.email } });
  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: { name: u.name, role: u.role, department: u.department },
    });
  }

  const created = await auth.api.signUpEmail({
    body: {
      name: u.name,
      email: u.email,
      password: u.password,
    },
  });

  return prisma.user.update({
    where: { id: created.user.id },
    data: {
      role: u.role,
      department: u.department,
      emailVerified: true,
    },
  });
}

async function seed() {
  console.log("Seeding SocietyCare database...");

  const userMap = new Map<string, string>();
  for (const u of DEMO_USERS) {
    const saved = await ensureUser(u);
    userMap.set(u.email, saved.id);
    console.log(`  ✓ User ready: ${u.email} (${u.role}${u.department ? ` / ${u.department}` : ""})`);
  }

  const existingTickets = await prisma.ticket.count();
  if (existingTickets > 0) {
    console.log(`Skipping sample tickets (${existingTickets} already exist).`);
    return;
  }

  const plumberId = userMap.get("plumber@societycare.local")!;
  const electricianId = userMap.get("electrician@societycare.local")!;
  const cleaningId = userMap.get("cleaning@societycare.local")!;
  const securityId = userMap.get("security@societycare.local")!;

  const sampleTickets = [
    {
      subject: "Wing B passenger lift stuck on 3rd floor",
      description:
        "The main lift in Wing B suddenly stopped between 3rd and 4th floor with 2 residents inside. Emergency alarm is ringing!",
      residentName: "Ananya Deshmukh",
      residentEmail: "ananya.b304@example.com",
      wing: "B",
      flatNumber: "304",
      category: "electrical" as const,
      priority: "emergency" as const,
      status: "in_progress" as const,
      aiSummary: "Wing B lift stuck between 3rd & 4th floor with residents inside.",
      aiAction: "emergency_alert",
      assignedToId: electricianId,
      reply: {
        authorType: "ai" as const,
        authorName: "SocietyCare AI",
        body: "🚨 EMERGENCY ALERT logged for B-304. Dispatched to Suresh Verma (Electrician) and Secretary notified immediately.",
      },
    },
    {
      subject: "Bathroom sink pipe leaking continuously",
      description:
        "Water is dripping heavily from under the washbasin pipe in B-402 since morning. Please send a plumber.",
      residentName: "Rohit Mehta",
      residentEmail: "rohit.b402@example.com",
      wing: "B",
      flatNumber: "402",
      category: "plumbing" as const,
      priority: "high" as const,
      status: "open" as const,
      aiSummary: "Washbasin pipe leakage in flat B-402 requiring plumber visit.",
      aiAction: "assigned_staff",
      assignedToId: plumberId,
      reply: {
        authorType: "ai" as const,
        authorName: "SocietyCare AI",
        body: "Complaint registered for B-402. Assigned to Ramesh Kumar (Plumber).",
      },
    },
    {
      subject: "What are the guest parking rules for overnight stay?",
      description:
        "My parents are visiting this weekend by car. Where can they park and do we need a pass for overnight parking?",
      residentName: "Priya Nair",
      residentEmail: "priya.a201@example.com",
      wing: "A",
      flatNumber: "201",
      category: "security_parking" as const,
      priority: "low" as const,
      status: "resolved" as const,
      resolvedAt: new Date(),
      aiSummary: "Resident asking about overnight guest parking policy.",
      aiAction: "auto_resolved",
      assignedToId: null,
      reply: {
        authorType: "ai" as const,
        authorName: "SocietyCare AI (Knowledge Base)",
        body: "Visitor vehicles are allowed in the designated Visitor Zone near Gate 2 for up to 6 hours. Overnight guest parking requires prior approval in the Security register at Gate 1.",
      },
    },
    {
      subject: "Corridor near C-102 not swept since 2 days",
      description:
        "Dry leaves and dust have accumulated on the 1st floor corridor of Wing C.",
      residentName: "Karan Joshi",
      residentEmail: "karan.c102@example.com",
      wing: "C",
      flatNumber: "102",
      category: "cleaning_waste" as const,
      priority: "medium" as const,
      status: "open" as const,
      aiSummary: "Wing C 1st floor corridor needs sweeping.",
      aiAction: "assigned_staff",
      assignedToId: cleaningId,
      reply: {
        authorType: "ai" as const,
        authorName: "SocietyCare AI",
        body: "Complaint registered for C-102. Assigned to Mahesh Patil (Housekeeping).",
      },
    },
    {
      subject: "Unauthorized car parked in D-501 slot",
      description:
        "An unknown white sedan without a society sticker has parked in my allotted slot D-501.",
      residentName: "Neha Kulkarni",
      residentEmail: "neha.d501@example.com",
      wing: "D",
      flatNumber: "501",
      category: "security_parking" as const,
      priority: "medium" as const,
      status: "resolved" as const,
      resolvedAt: new Date(),
      aiSummary: "Unauthorized vehicle in D-501 allotted parking slot.",
      aiAction: "assigned_staff",
      assignedToId: securityId,
      reply: {
        authorType: "staff" as const,
        authorName: "Vikram Singh (Security)",
        body: "Vehicle owner traced from Gate 1 visitor log and car has been moved to Visitor Zone.",
      },
    },
  ];

  for (const item of sampleTickets) {
    const { reply, ...ticketData } = item;
    await prisma.ticket.create({
      data: {
        ...ticketData,
        replies: {
          create: [reply],
        },
      },
    });
  }

  console.log("  ✓ Created 5 sample society complaints.");
  console.log("\nDemo Login Credentials (password: password123):");
  console.log("  Secretary (Admin): admin@societycare.local");
  console.log("  Plumber (Staff):   plumber@societycare.local");
  console.log("  Electrician:       electrician@societycare.local");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
