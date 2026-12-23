import {
  expect,
  test,
  violationFingerprints,
} from "../../utils/accessibility-test";
import { DEFAULT_CAPACITY, TODAY } from "../../utils/mocks";
import { goToEnergyPlannerWithSeed } from "../../utils/seed-storage";

test.describe("Planner settings", () => {
  test("opens from the planner and edits zones", async ({ page }) => {
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
    });
    await page.getByRole("link", { name: "Settings" }).click();
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();

    await page.getByRole("button", { name: "Edit zones" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("today's starting pace begins where the sliders are set to start", async ({
    page,
  }) => {
    // No reading yet today, so the starting pace opens on the planner
    await goToEnergyPlannerWithSeed(page, {});
    await page.goto("/energy-planner/settings");
    await page.getByLabel("Where the sliders start").selectOption("25");

    await page
      .getByRole("link", { name: "Energy Planner", exact: true })
      .click();
    const modal = page.getByRole("dialog", { name: "Starting pace" });
    await expect(modal.getByRole("slider", { name: "Physical" })).toHaveValue(
      "25",
    );
    await expect(modal.getByText(/sliders start at 25 spoons/)).toBeVisible();
  });

  test("has no automatically detectable accessibility issues", async ({
    page,
    makeAxeBuilder,
  }) => {
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
    });
    await page.goto("/energy-planner/settings");
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    const results = await makeAxeBuilder().analyze();
    expect(violationFingerprints(results)).toMatchSnapshot();
  });
});
