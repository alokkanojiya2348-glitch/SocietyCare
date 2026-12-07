import assert from "node:assert/strict";
import test from "node:test";
import {
  CATEGORY_META,
  createReplySchema,
  createStaffSchema,
  extractTopIssues,
  formatDepartmentLabel,
  formatRoleLabel,
  loginSchema,
  publicComplaintSchema,
  publicReplySchema,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  trackComplaintSchema,
  updateTicketSchema,
} from "@societycare/core";
import { classifyTicket } from "../server/src/lib/classify-ticket.js";

test("Unit 1: publicComplaintSchema validates valid resident input and uppercases wing", () => {
  const result = publicComplaintSchema.safeParse({
    residentName: "Alok Kanojiya",
    residentEmail: "alok@example.com",
    wing: "b",
    flatNumber: "402",
    subject: "Bathroom pipe leak",
    description: "Water is leaking continuously from under the washbasin pipe.",
  });

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.wing, "B");
    assert.equal(result.data.flatNumber, "402");
  }
});

test("Unit 2: publicComplaintSchema rejects invalid email and short description", () => {
  const badEmail = publicComplaintSchema.safeParse({
    residentName: "Alok",
    residentEmail: "not-an-email",
    wing: "A",
    flatNumber: "101",
    subject: "Tap broken",
    description: "Tap in kitchen is broken since yesterday.",
  });
  assert.equal(badEmail.success, false);

  const shortDesc = publicComplaintSchema.safeParse({
    residentName: "Alok",
    residentEmail: "alok@example.com",
    wing: "A",
    flatNumber: "101",
    subject: "Tap broken",
    description: "Broken",
  });
  assert.equal(shortDesc.success, false);
});

test("Unit 3: trackComplaintSchema coerces positive ticketNumber and rejects 0/negative", () => {
  const valid = trackComplaintSchema.safeParse({
    ticketNumber: "12",
    email: "resident@example.com",
  });
  assert.equal(valid.success, true);
  if (valid.success) assert.equal(valid.data.ticketNumber, 12);

  const invalid = trackComplaintSchema.safeParse({
    ticketNumber: "0",
    email: "resident@example.com",
  });
  assert.equal(invalid.success, false);

  const emailOnly = trackComplaintSchema.safeParse({
    ticketNumber: "",
    email: "resident@example.com",
  });
  assert.equal(emailOnly.success, true);
  if (emailOnly.success) assert.equal(emailOnly.data.ticketNumber, undefined);
});

test("Unit 4: updateTicketSchema, createReplySchema, and createStaffSchema enforce valid enums", () => {
  assert.equal(updateTicketSchema.safeParse({ status: "resolved", priority: "high" }).success, true);
  assert.equal(updateTicketSchema.safeParse({ status: "invalid_status" }).success, false);
  assert.equal(createReplySchema.safeParse({ body: "" }).success, false);
  assert.equal(
    createStaffSchema.safeParse({
      name: "Raju",
      email: "raju@societycare.local",
      password: "123",
    }).success,
    false,
  );
});

test("Unit 5: CATEGORY_META maps physical categories to technician departments", () => {
  assert.equal(CATEGORY_META.plumbing.department, "plumbing");
  assert.equal(CATEGORY_META.electrical.department, "electrical");
  assert.equal(CATEGORY_META.cleaning_waste.department, "cleaning_waste");
  assert.equal(CATEGORY_META.security_parking.department, "security_parking");
  assert.equal(CATEGORY_META.general.department, "general");
  assert.equal(CATEGORY_META.billing_rules.department, null);
  assert.ok(TICKET_CATEGORIES.includes("plumbing"));
  assert.ok(TICKET_PRIORITIES.includes("emergency"));
});

test("Unit 6: classifyTicket detects emergency, plumbing, and wing/flat from text", async () => {
  const emergency = await classifyTicket({
    subject: "Short circuit and sparks in Wing C lift room",
    description: "Smoke coming from electrical panel near C-204! Emergency!",
  });
  assert.equal(emergency.priority, "emergency");
  assert.equal(emergency.category, "electrical");
  assert.equal(emergency.wing, "C");
  assert.equal(emergency.flatNumber, "204");
  assert.equal(emergency.isInfoQuery, false);

  const plumbing = await classifyTicket({
    subject: "Bathroom tap pipe leaking",
    description: "Water dripping continuously under washbasin in B-402.",
    wing: "B",
    flatNumber: "402",
  });
  assert.equal(plumbing.category, "plumbing");
  assert.equal(plumbing.isInfoQuery, false);

  const general = await classifyTicket({
    subject: "Main door lock broken and tile cracked",
    description: "Need maintenance for broken door handle and wall plaster damage in A-305.",
  });
  assert.equal(general.category, "general");
  assert.equal(general.isInfoQuery, false);

  const infoQuery = await classifyTicket({
    subject: "Guest parking rules & water timings?",
    description: "What are the daily water supply timings and overnight guest parking rules?",
  });
  assert.equal(infoQuery.isInfoQuery, true);
});

test("Unit 7: loginSchema validates email format and required password", () => {
  const valid = loginSchema.safeParse({
    email: "admin@societycare.local",
    password: "password123",
  });
  assert.equal(valid.success, true);

  const invalid = loginSchema.safeParse({
    email: "bad-email",
    password: "",
  });
  assert.equal(invalid.success, false);
  if (!invalid.success) {
    const messages = invalid.error.issues.map((i) => i.message);
    assert.ok(messages.includes("Please enter a valid email"));
    assert.ok(messages.includes("Password is required"));
  }
});

test("Unit 8: publicReplySchema validates resident follow-up and reopen payload", () => {
  const valid = publicReplySchema.safeParse({
    ticketNumber: "42",
    email: "resident@example.com",
    body: "Water started leaking again today morning.",
    reopen: true,
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.ticketNumber, 42);
    assert.equal(valid.data.reopen, true);
  }

  const invalid = publicReplySchema.safeParse({
    ticketNumber: "42",
    email: "resident@example.com",
    body: "a",
  });
  assert.equal(invalid.success, false);
});

test("Unit 9: formatRoleLabel capitalizes roles and formatDepartmentLabel uses short names", () => {
  assert.equal(formatRoleLabel("admin"), "Admin");
  assert.equal(formatRoleLabel("agent"), "Agent");
  assert.equal(formatDepartmentLabel("cleaning_waste"), "Cleaning");
  assert.equal(formatDepartmentLabel("security_parking"), "Security");
  assert.equal(formatDepartmentLabel("plumbing"), "Plumbing");
  assert.equal(formatDepartmentLabel("electrical"), "Electrical");
  assert.equal(formatDepartmentLabel("general"), "General");
  assert.equal(formatDepartmentLabel(null), "General");
});

test("Unit 10: extractTopIssues groups repeated complaints like pipe leaking and ranks highest first", () => {
  const issues = extractTopIssues([
    { id: "1", subject: "Kitchen sink pipe leaking", status: "open" },
    { id: "2", subject: "Bathroom pipe likking in B-301", status: "open" },
    { id: "3", subject: "Washbasin tap dripping since morning", status: "resolved" },
    { id: "4", subject: "Pani ka time", status: "resolved" },
    { id: "5", subject: "Lift not working in Wing A", status: "in_progress" },
  ]);

  assert.equal(issues[0]?.key, "pipe_leak");
  assert.equal(issues[0]?.label, "Pipe & Tap Leaking");
  assert.equal(issues[0]?.count, 3);
  assert.equal(issues[0]?.pendingCount, 2);
});
