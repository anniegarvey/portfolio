import {
  expect,
  test,
  violationFingerprints,
} from "../../utils/accessibility-test";
import { DEFAULT_CAPACITY, TODAY } from "../../utils/mocks";
import { goToEnergyPlannerWithSeed } from "../../utils/seed-storage";

const FIRST = "Your energy is limited";

test.describe("Welcome screens for someone new", () => {
  // Start as someone who hasn't seen them (other specs start as if they have)
  test.use({ storageState: { cookies: [], origins: [] } });

  test("walk through, then the day's first energy check", async ({ page }) => {
    await goToEnergyPlannerWithSeed(page, {});
    const intro = page.getByRole("dialog", { name: FIRST });
    await expect(intro).toBeVisible();

    for (const title of [
      "Your kinds of energy",
      "Your times of day",
      "How a day works",
      "Points, games, and your data",
    ]) {
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Next", exact: true })
        .click();
      await expect(page.getByRole("dialog", { name: title })).toBeVisible();
    }
    await page.getByRole("button", { name: "Let's check in" }).click();

    await expect(
      page.getByRole("dialog", { name: "Starting pace" }),
    ).toBeVisible();

    // Seen once is enough
    await page.reload();
    await expect(
      page.getByRole("dialog", { name: "Starting pace" }),
    ).toBeVisible();
    await expect(page.getByRole("dialog", { name: FIRST })).toHaveCount(0);
  });

  test("can be skipped", async ({ page }) => {
    await goToEnergyPlannerWithSeed(page, {});
    await page.getByRole("button", { name: "Skip intro" }).click();
    await expect(
      page.getByRole("dialog", { name: "Starting pace" }),
    ).toBeVisible();
  });

  test("has no automatically detectable accessibility issues", async ({
    page,
    makeAxeBuilder,
  }) => {
    await goToEnergyPlannerWithSeed(page, {});
    await expect(page.getByRole("dialog", { name: FIRST })).toBeVisible();
    const results = await makeAxeBuilder().analyze();
    expect(violationFingerprints(results)).toMatchSnapshot();
  });
});

test("About can show the welcome screens again", async ({ page }) => {
  await goToEnergyPlannerWithSeed(page, {
    dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
  });
  await page.goto("/energy-planner/about");
  await page.getByRole("link", { name: /^Watch the intro again/ }).click();
  await expect(page.getByRole("dialog", { name: FIRST })).toBeVisible();

  await page.getByRole("button", { name: "Skip intro" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/energy-planner$/);
});
