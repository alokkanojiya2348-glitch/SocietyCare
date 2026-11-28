import { expect, test } from "@playwright/test";

const TEST_RESIDENT_EMAIL = "playwright-e2e@societycare.local";

test.describe.serial("SocietyCare End-to-End Browser Flow", () => {
  test.afterAll(async () => {
    await import("../server/src/lib/env.js");
    const { prisma } = await import("../server/src/lib/prisma.js");
    await prisma.ticket.deleteMany({
      where: { residentEmail: TEST_RESIDENT_EMAIL },
    });
    await prisma.$disconnect();
  });

  test("1. Resident submits complaint on /report and tracks live assignment", async ({
    page,
  }) => {
    await page.goto("/report");
    await expect(
      page.getByRole("heading", { name: /Resident Complaint & Maintenance Portal/i }),
    ).toBeVisible();

    await page.getByPlaceholder("e.g. Rohit Mehta").fill("Playwright Resident");
    await page.getByPlaceholder("rohit@example.com").fill(TEST_RESIDENT_EMAIL);
    await page.locator("select").first().selectOption("B");
    await page.getByPlaceholder("e.g. 402").fill("409");
    await page
      .getByPlaceholder("e.g. Bathroom pipe leaking since morning")
      .fill("Bathroom washbasin pipe leaking");
    await page
      .getByPlaceholder(/Share details so the right technician/i)
      .fill("Water is dripping continuously under the bathroom washbasin in B-409.");

    await page.getByRole("button", { name: /Submit Complaint/i }).click();

    await expect(page.getByText(/Complaint #\d+ Registered!/i)).toBeVisible();
    await page.getByRole("button", { name: /Check Live Status/i }).click();

    await expect(page.getByText("Bathroom washbasin pipe leaking")).toBeVisible();
    await expect(page.getByText("B-409")).toBeVisible();
    // Wait for PgBoss + AI triage to assign Plumber
    await expect(page.getByText(/Ramesh Kumar \(Plumber\)/i)).toBeVisible({
      timeout: 15_000,
    });
  });

  test("2. Admin logs in, views dashboard, runs AI Summarize, Polish with AI, and Resolves", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Secretary \(Admin\)/i }).click();

    await expect(page.getByText(/Greenwood Residency CHS Overview/i)).toBeVisible();
    await expect(page.getByText("Alok", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Complaints", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: /All Society Complaints/i }),
    ).toBeVisible();

    const complaintLink = page.getByRole("link", {
      name: "Bathroom washbasin pipe leaking",
    });
    await expect(complaintLink).toBeVisible();
    await complaintLink.click();

    // AI Summarize
    await page.getByRole("button", { name: /AI Summarize/i }).click();
    await expect(page.getByText(/AI Complaint Summary/i)).toBeVisible();

    // Polish with AI
    const replyBox = page.getByPlaceholder(/Write a quick note/i);
    await replyBox.fill("pipe gasket change kar diya hai ab leak band hai");
    await page.getByRole("button", { name: /Polish with AI/i }).click();
    await expect(replyBox).not.toHaveValue(
      "pipe gasket change kar diya hai ab leak band hai",
      { timeout: 15_000 },
    );

    // Change status to Resolved and check timeline notification
    const statusSelect = page
      .locator("div")
      .filter({ hasText: /^Status$/ })
      .locator("..")
      .locator("select")
      .first();
    await statusSelect.selectOption("resolved");
    await expect(page.getByText(/marked as Resolved/i)).toBeVisible({
      timeout: 10_000,
    });
  });
});
