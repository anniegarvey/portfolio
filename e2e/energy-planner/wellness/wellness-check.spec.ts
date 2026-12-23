import { expect, test } from "../../utils/accessibility-test";
import { DEFAULT_CAPACITY, TODAY } from "../../utils/mocks";
import { goToEnergyPlannerWithSeed } from "../../utils/seed-storage";
import { seedWellnessConfig } from "../../utils/seed-wellness";

test.describe("Wellness dashboard back link", () => {
  test("navigates back to Energy Planner", async ({ page, makeAxeBuilder }) => {
    await page.goto("/energy-planner/wellness", { waitUntil: "load" });

    const backLink = page
      .locator("main")
      .getByRole("link", { name: /energy planner/i });
    await expect(backLink).toBeVisible();

    const accessibilityScanResults = await makeAxeBuilder()
      .include("main > a")
      .analyze();
    expect(accessibilityScanResults.violations).toEqual([]);

    await backLink.click();
    await page.waitForURL("**/energy-planner");
  });
});

test.describe("Wellness Check", () => {
  test.beforeEach(async ({ page }) => {
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
    });
    await seedWellnessConfig(page, {
      enabled: true,
      anchorDate: TODAY,
      frequency: 1,
      unit: "days",
      metrics: [
        {
          id: "a3f8d1c2-7b4e-4f9a-8c6d-1e2f3a4b5c6d",
          label: "Overall mood",
          lowLabel: "Low",
          highLabel: "Great",
        },
      ],
    });
    await page.goto("/energy-planner", { waitUntil: "load" });
    await page.getByTestId("selected-activities").waitFor({ state: "visible" });
  });

  test("fills a check and sees it in the dashboard trend and entries list", async ({
    page,
  }) => {
    const checkCard = page.getByRole("region", {
      name: "Wellness check",
      exact: true,
    });
    // Folded to one line until opened
    await checkCard.getByRole("button", { name: "Open" }).click();
    await checkCard.getByRole("button", { name: "5 – Great" }).click();

    await checkCard.getByRole("button", { name: "Save" }).click();

    await expect(checkCard).not.toBeVisible();

    await page.goto("/energy-planner/wellness", { waitUntil: "load" });

    const trendsSection = page.getByRole("region", { name: "Wellness trends" });
    await expect(trendsSection).toBeVisible();
    await expect(
      trendsSection.getByRole("img", { name: "Overall mood trend" }),
    ).toBeVisible();

    const entriesList = page.getByRole("list", { name: "Wellness entries" });
    await expect(entriesList).toBeVisible();

    const entryRow = entriesList.getByRole("listitem").first();
    await expect(entryRow).toBeVisible();
    await expect(entryRow.getByText("Overall mood")).toBeVisible();
    await expect(entryRow.getByText("5", { exact: true })).toBeVisible();
  });
});

test.describe("Burnout check-in", () => {
  test("sets up from the check, ticks signs, and sees the zone in history", async ({
    page,
    makeAxeBuilder,
  }) => {
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
    });
    await seedWellnessConfig(page, {
      enabled: true,
      anchorDate: TODAY,
      frequency: 1,
      unit: "days",
      metrics: [
        { id: "a3f8d1c2-7b4e-4f9a-8c6d-1e2f3a4b5c6d", label: "Overall mood" },
      ],
    });
    await page.goto("/energy-planner", { waitUntil: "load" });
    const checkCard = page.getByRole("region", {
      name: "Wellness check",
      exact: true,
    });
    await checkCard.getByRole("button", { name: "Open" }).click();

    await checkCard
      .getByRole("button", { name: "Add a burnout check-in" })
      .click();
    const setup = page.getByRole("dialog", {
      name: "Set up a burnout check-in",
    });
    await setup.getByRole("button", { name: "Get started" }).click();
    await setup.getByRole("button", { name: "Next" }).click();
    await setup
      .getByRole("button", {
        name: "Add example: A morning with nothing planned",
      })
      .click();
    await setup.getByRole("button", { name: "Next" }).click();
    await setup.getByRole("button", { name: "Next" }).click();
    await setup.getByRole("button", { name: "Start checking in" }).click();
    await expect(setup).not.toBeVisible();

    for (const sign of [
      "Exhausted even after sleeping",
      "Brain fog thicker than usual",
      "Withdrawing from people more",
      "Cancelling plans consistently",
      "Masking feeling unbearable",
    ]) {
      await checkCard.getByRole("checkbox", { name: sign }).check();
    }
    await expect(
      checkCard.getByRole("region", { name: "Recovery plan" }),
    ).toContainText("A morning with nothing planned");
    const cardScan = await makeAxeBuilder()
      .include('section[aria-label="Wellness check"]')
      .analyze();
    expect(cardScan.violations).toEqual([]);
    await checkCard.getByRole("button", { name: "Save" }).click();

    const done = page.getByRole("region", { name: "Wellness check done" });
    await expect(done).toContainText("Amber");
    await expect(done).toContainText("A morning with nothing planned");

    await page.goto("/energy-planner/wellness", { waitUntil: "load" });
    const entriesList = page.getByRole("list", { name: "Wellness entries" });
    await expect(entriesList.getByText("Amber · 5 signs")).toBeVisible();
    await entriesList.getByText("Warning signs ticked (5 of 32)").click();
    const dashboardScan = await makeAxeBuilder().include("main").analyze();
    expect(dashboardScan.violations).toEqual([]);
  });
});
