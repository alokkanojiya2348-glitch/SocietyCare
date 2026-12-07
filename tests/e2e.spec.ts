import { expect, test } from "@playwright/test";

const TEST_RESIDENT_EMAIL = "playwright-e2e@societycare.local";
let createdTicketNumber = "";

test.describe.serial("SocietyCare End-to-End Browser Flow", () => {
  test.beforeAll(async () => {
    await import("../server/src/lib/env.js");
    const { prisma } = await import("../server/src/lib/prisma.js");
    await prisma.ticket.deleteMany({
      where: { residentEmail: TEST_RESIDENT_EMAIL },
    });
    await prisma.$disconnect();
  });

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

    const banner = page.getByText(/Complaint #\d+ Registered!/i);
    await expect(banner).toBeVisible();
    const bannerText = (await banner.textContent()) || "";
    const match = bannerText.match(/Complaint #(\d+)/i);
    createdTicketNumber = match ? match[1] : "";
    expect(createdTicketNumber).not.toBe("");

    await page.getByRole("button", { name: /Check Live Status/i }).click();

    await expect(page.getByText("Bathroom washbasin pipe leaking")).toBeVisible();
    await expect(page.getByText("B-409", { exact: true })).toBeVisible();

    // Poll Track button until PgBoss + AI triage assigns Ramesh Kumar (Plumber)
    await expect(async () => {
      const trackBtn = page.getByRole("button", { name: /^Track$/ });
      await expect(trackBtn).toBeEnabled();
      await Promise.all([
        page.waitForResponse(
          (res) =>
            res.url().includes("/api/public/complaints/track") && res.status() === 200,
        ),
        trackBtn.click(),
      ]);
      await expect(page.getByText(/Ramesh Kumar \(Plumber\)/i).first()).toBeVisible({
        timeout: 1_000,
      });
    }).toPass({ intervals: [1_000, 1_500, 2_000], timeout: 25_000 });
  });

  test("2. Admin logs in, views dashboard, runs AI Summarize, Polish with AI, and Resolves", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Secretary \(Admin\)/i }).click();

    await expect(page.getByText(/Greenwood Residency CHS Overview/i)).toBeVisible();
    await expect(page.getByText("Alok", { exact: true }).first()).toBeVisible();

    await page.getByRole("link", { name: "Complaints", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: /All Society Complaints/i }),
    ).toBeVisible();

    // Verify Most Repeated Issues bar and click-to-filter
    await expect(page.getByText("Most Repeated Issues")).toBeVisible();
    const pipeIssueBtn = page.getByRole("button", { name: /Pipe & Tap Leaking/i });
    await expect(pipeIssueBtn).toBeVisible();
    await pipeIssueBtn.click();
    await expect(page.getByText(/Issue:\s*Pipe & Tap Leaking/i)).toBeVisible();

    const complaintLink = page
      .getByRole("link", {
        name: "Bathroom washbasin pipe leaking",
      })
      .first();
    await expect(complaintLink).toBeVisible();
    await page.getByRole("button", { name: "Show all issues" }).click();
    await expect(page.getByText(/Issue:\s*Pipe & Tap Leaking/i)).toBeHidden();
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
      .locator("label", { hasText: /^Status$/ })
      .locator("..")
      .locator("select");
    await statusSelect.selectOption("resolved");
    await expect(page.getByText(/marked as Resolved/i).first()).toBeVisible({
      timeout: 10_000,
    });

    // Verify Maintenance Staff role capitalization and short department names
    await page.getByRole("link", { name: "Maintenance Staff", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: /Maintenance Staff & Departments/i }),
    ).toBeVisible();
    await expect(page.locator("tbody").getByText("Admin", { exact: true }).first()).toBeVisible();
    await expect(page.locator("tbody").getByText("Agent", { exact: true }).first()).toBeVisible();
    await expect(page.locator("option", { hasText: "Dept: Plumbing" })).toBeAttached();
    await expect(page.locator("tbody option", { hasText: /^Cleaning$/ }).first()).toBeAttached();
    await expect(page.locator("tbody option", { hasText: /^Security$/ }).first()).toBeAttached();
  });

  test("3. Inline field-level validation appears on empty Login & Complaint forms", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /^Sign In$/ }).click();
    await expect(page.getByText("Please enter a valid email")).toBeVisible();
    await expect(page.getByText("Password is required")).toBeVisible();

    await page.goto("/report");
    await page.getByRole("button", { name: /Submit Complaint/i }).click();
    await expect(page.getByText("Name must be at least 2 characters")).toBeVisible();
    await expect(page.getByText("Please enter a valid email address")).toBeVisible();
    await expect(page.getByText("Flat number is required")).toBeVisible();
    await expect(page.getByText("Subject must be at least 4 characters")).toBeVisible();
    await expect(
      page.getByText("Please describe the issue (min 10 characters)"),
    ).toBeVisible();
  });

  test("4. Mobile viewport (375x812) renders Resident Portal & Admin Console without overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });

    await page.goto("/report");
    await expect(
      page.getByRole("heading", { name: /Resident Complaint & Maintenance Portal/i }),
    ).toBeVisible();
    const reportOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(reportOverflow).toBe(false);

    await page.goto("/login");
    await page.getByRole("button", { name: /Secretary \(Admin\)/i }).click();
    await expect(page.getByText(/Greenwood Residency CHS Overview/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Sign Out/i })).toBeVisible();

    const adminOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(adminOverflow).toBe(false);
  });

  test("5. Resident tracks resolved complaint, posts follow-up, and reopens it", async ({
    page,
  }) => {
    await page.goto("/report");
    await page.getByRole("button", { name: /Track Your Complaint/i }).click();

    await page.getByPlaceholder("e.g. 2").fill(createdTicketNumber);
    await page.getByPlaceholder("rohit.b402@example.com").fill(TEST_RESIDENT_EMAIL);
    await page.getByRole("button", { name: /^Track$/ }).click();

    await expect(page.getByText("Bathroom washbasin pipe leaking")).toBeVisible();
    await expect(page.getByText(/Re-open this complaint/i)).toBeVisible();

    await page
      .getByPlaceholder(/Add a follow-up note or question/i)
      .fill("Water is still dripping slightly under the sink.");
    await page.getByLabel(/Re-open this complaint/i).check();
    await page.getByRole("button", { name: /Re-open & Send Reply/i }).click();

    await expect(
      page.getByText(/Water is still dripping slightly under the sink\./i),
    ).toBeVisible();
    await expect(page.getByText(/^Open$/).first()).toBeVisible();
  });

  test("6. Resident enters ONLY Registered Email (no Complaint ID) to see all their complaints", async ({
    page,
  }) => {
    // Create a second complaint with the same resident email
    await page.goto("/report");
    await page.getByPlaceholder("e.g. Rohit Mehta").fill("Playwright Resident");
    await page.getByPlaceholder("rohit@example.com").fill(TEST_RESIDENT_EMAIL);
    await page.locator("select").first().selectOption("B");
    await page.getByPlaceholder("e.g. 402").fill("409");
    await page
      .getByPlaceholder("e.g. Bathroom pipe leaking since morning")
      .fill("Corridor light flickering near B-409");
    await page
      .getByPlaceholder(/Share details so the right technician/i)
      .fill("The LED light outside B-409 has been flickering since yesterday evening.");
    await page.getByRole("button", { name: /Submit Complaint/i }).click();
    await expect(page.getByText(/Complaint #\d+ Registered!/i)).toBeVisible();

    // Switch to Track tab, clear Complaint ID, search by email ONLY
    await page.getByRole("button", { name: /Track Your Complaint/i }).click();
    await page.getByPlaceholder("e.g. 2").fill("");
    await page.getByPlaceholder("rohit.b402@example.com").fill(TEST_RESIDENT_EMAIL);
    await page.getByRole("button", { name: /^Track$/ }).click();

    await expect(
      page.getByText(new RegExp(`All Complaints for ${TEST_RESIDENT_EMAIL} \\(2\\)`, "i")),
    ).toBeVisible();
    await expect(page.getByText("Corridor light flickering near B-409").first()).toBeVisible();
    await expect(page.getByText("Bathroom washbasin pipe leaking").first()).toBeVisible();
    // Detail card should NOT appear stacked below the multi-complaint list
    await expect(page.getByText(/Send Follow-up Update/i)).not.toBeVisible();

    // Click the older complaint to open its dedicated separate detail page
    await page
      .getByRole("button", { name: /Bathroom washbasin pipe leaking/i })
      .click();
    await expect(page).toHaveURL(/\/report\/track\/\d+/);
    await expect(
      page.getByText(/Water is still dripping slightly under the sink\./i),
    ).toBeVisible();

    // Navigate back to the all-complaints list
    await page.getByRole("link", { name: /Back to All Complaints/i }).click();
    await expect(
      page.getByText(new RegExp(`All Complaints for ${TEST_RESIDENT_EMAIL} \\(2\\)`, "i")),
    ).toBeVisible();
  });
});
