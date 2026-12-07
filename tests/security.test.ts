import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import test, { after, before } from "node:test";

const repoRoot = process.cwd();
const TEST_PORT = 3098;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

let serverProc: ChildProcess;
let adminCookie = "";
let plumberCookie = "";
let electricianTicketId = "";
let electricianTicketNumber = 0;
const cleanupIds: string[] = [];

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function getCookies(res: Response): string {
  const list = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  return list.map((c) => c.split(";")[0]).join("; ");
}

async function waitForHealth(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) return;
    } catch {}
    await sleep(300);
  }
  throw new Error("Security test server failed to start");
}

before(async () => {
  serverProc = spawn(process.execPath, [path.join(repoRoot, "server/dist/index.js")], {
    cwd: repoRoot,
    env: { ...process.env, PORT: String(TEST_PORT), NODE_ENV: "development" },
    stdio: "ignore",
  });
  await waitForHealth();

  // Sign in Admin
  const adminRes = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:5173" },
    body: JSON.stringify({ email: "admin@societycare.local", password: "password123" }),
  });
  assert.equal(adminRes.status, 200);
  adminCookie = getCookies(adminRes);

  // Sign in Plumber (agent)
  const plumberRes = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:5173" },
    body: JSON.stringify({ email: "plumber@societycare.local", password: "password123" }),
  });
  assert.equal(plumberRes.status, 200);
  plumberCookie = getCookies(plumberRes);

  // Create a test ticket assigned to Electrician for cross-staff isolation & privacy tests
  await import("../server/src/lib/env.js");
  const { prisma } = await import("../server/src/lib/prisma.js");
  const electrician = await prisma.user.findUnique({
    where: { email: "electrician@societycare.local" },
  });
  const created = await prisma.ticket.create({
    data: {
      subject: "Security test electrical issue",
      description: "Corridor bulb flickering in A-109",
      residentName: "Security Test Resident",
      residentEmail: "sec-test@societycare.local",
      wing: "A",
      flatNumber: "109",
      category: "electrical",
      priority: "medium",
      status: "open",
      assignedToId: electrician?.id ?? null,
      replies: {
        create: [
          {
            authorType: "staff",
            authorName: "Admin",
            body: "SECRET INTERNAL STAFF NOTE — MUST NOT LEAK TO PUBLIC",
            isInternal: true,
          },
          {
            authorType: "staff",
            authorName: "Admin",
            body: "Public update: Electrician scheduled.",
            isInternal: false,
          },
        ],
      },
    },
  });
  electricianTicketId = created.id;
  electricianTicketNumber = created.ticketNumber;
  cleanupIds.push(created.id);
});

after(async () => {
  if (cleanupIds.length > 0) {
    const { prisma } = await import("../server/src/lib/prisma.js");
    await prisma.ticket.deleteMany({ where: { id: { in: cleanupIds } } });
    await prisma.$disconnect();
  }
  serverProc?.kill("SIGTERM");
});

test("Security 1: Unauthenticated requests to protected APIs are rejected with 401", async () => {
  const endpoints = [
    ["GET", "/api/tickets"],
    ["GET", "/api/analytics"],
    ["GET", "/api/users"],
    ["POST", `/api/tickets/${electricianTicketId}/summarize`],
    ["PATCH", `/api/tickets/${electricianTicketId}`],
  ] as const;

  for (const [method, url] of endpoints) {
    const res = await fetch(`${BASE_URL}${url}`, { method });
    assert.equal(res.status, 401, `Expected 401 for ${method} ${url}, got ${res.status}`);
  }
});

test("Security 2: Maintenance staff (Plumber) cannot access Admin-only endpoints (403)", async () => {
  const createUser = await fetch(`${BASE_URL}/api/users`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: plumberCookie },
    body: JSON.stringify({
      name: "Rogue Admin",
      email: "rogue@societycare.local",
      password: "password123",
      role: "admin",
    }),
  });
  assert.equal(createUser.status, 403);

  const syncEmail = await fetch(`${BASE_URL}/api/tickets/sync-email`, {
    method: "POST",
    headers: { cookie: plumberCookie },
  });
  assert.equal(syncEmail.status, 403);
});

test("Security 3: Staff isolation — Plumber cannot read or modify Electrician's ticket (403)", async () => {
  const getRes = await fetch(`${BASE_URL}/api/tickets/${electricianTicketId}`, {
    headers: { cookie: plumberCookie },
  });
  assert.equal(getRes.status, 403);

  const patchRes = await fetch(`${BASE_URL}/api/tickets/${electricianTicketId}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", cookie: plumberCookie },
    body: JSON.stringify({ status: "resolved" }),
  });
  assert.equal(patchRes.status, 403);
});

test("Security 4: Resident tracking requires matching email and hides internal staff notes", async () => {
  // Wrong email must not leak another resident's complaint
  const wrongEmail = await fetch(
    `${BASE_URL}/api/public/complaints/track?ticketNumber=${electricianTicketNumber}&email=attacker@example.com`,
  );
  assert.equal(wrongEmail.status, 404);

  // Matching email returns public replies ONLY — never internal notes
  const validTrack = await fetch(
    `${BASE_URL}/api/public/complaints/track?ticketNumber=${electricianTicketNumber}&email=sec-test@societycare.local`,
  );
  assert.equal(validTrack.status, 200);
  const data = await validTrack.json();
  const bodies = (data.ticket.replies as Array<{ body: string }>).map((r) => r.body);
  assert.ok(
    !bodies.some((b) => b.includes("SECRET INTERNAL STAFF NOTE")),
    "Internal note leaked in public track API!",
  );
  assert.ok(bodies.some((b) => b.includes("Electrician scheduled")));
});

test("Security 5: Production CORS blocks untrusted cross-origin login attempts", async () => {
  const badOriginRes = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://evil-phishing-site.com",
      cookie: adminCookie,
    },
    body: JSON.stringify({ email: "admin@societycare.local", password: "password123" }),
  });
  assert.equal(badOriginRes.status, 403);
});

test("Security 6: Malformed inputs return 400 validation errors instead of 500", async () => {
  const res = await fetch(`${BASE_URL}/api/public/complaints`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      residentName: "X",
      residentEmail: "bad",
      wing: "",
      flatNumber: "",
      subject: "Hi",
      description: "short",
    }),
  });
  assert.equal(res.status, 400);
});

test("Security 7: Admin accounts cannot be removed (403)", async () => {
  // Create another admin to test deletion attempt
  const createAdminRes = await fetch(`${BASE_URL}/api/users`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: adminCookie },
    body: JSON.stringify({
      name: "Second Admin",
      email: "second-admin@societycare.local",
      password: "password123",
      role: "admin",
    }),
  });
  assert.equal(createAdminRes.status, 201);
  const { user } = await createAdminRes.json();

  // Attempt to delete the admin account
  const deleteRes = await fetch(`${BASE_URL}/api/users/${user.id}`, {
    method: "DELETE",
    headers: { cookie: adminCookie },
  });
  assert.equal(deleteRes.status, 403);
  const data = await deleteRes.json();
  assert.match(data.error, /Admin accounts cannot be removed/i);

  // Clean up created user in DB
  const { prisma } = await import("../server/src/lib/prisma.js");
  await prisma.user.delete({ where: { id: user.id } });
});

test("Security 8: Resident follow-up reply requires matching email (404 on mismatch)", async () => {
  const res = await fetch(`${BASE_URL}/api/public/complaints/reply`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ticketNumber: electricianTicketNumber,
      email: "attacker@example.com",
      body: "Hijack attempt on another resident's ticket",
      reopen: true,
    }),
  });
  assert.equal(res.status, 404);
});

test("Security 9: Email-only tracking returns only matching email tickets and hides internal notes", async () => {
  const wrongEmail = await fetch(
    `${BASE_URL}/api/public/complaints/track?email=attacker@example.com`,
  );
  assert.equal(wrongEmail.status, 404);

  const validRes = await fetch(
    `${BASE_URL}/api/public/complaints/track?email=sec-test@societycare.local`,
  );
  assert.equal(validRes.status, 200);
  const data = await validRes.json();
  assert.ok(Array.isArray(data.tickets) && data.tickets.length >= 1);
  const bodies = (data.tickets as Array<{ replies: Array<{ body: string }> }>)
    .flatMap((t) => t.replies)
    .map((r) => r.body);
  assert.ok(
    !bodies.some((b) => b.includes("SECRET INTERNAL STAFF NOTE")),
    "Internal note leaked in email-only track API!",
  );
});
