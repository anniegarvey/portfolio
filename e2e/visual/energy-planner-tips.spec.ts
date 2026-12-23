import { expect, test } from "@playwright/test";
import { DEFAULT_CAPACITY } from "../utils/mocks";
import { goToEnergyPlannerWithSeed } from "../utils/seed-storage";
import { pinDay, TODAY } from "./pinned-day";

test.describe.configure({ mode: "serial" });

for (const theme of ["light", "dark"] as const) {
  test(`tip card, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await pinDay(page);
    await page.goto("/");
    await page.evaluate((t) => {
      localStorage.setItem("theme", t);
      localStorage.setItem("energy-planner-tips", "on");
    }, theme);
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
    });
    await expect(page.getByRole("note", { name: "Tip" })).toHaveScreenshot(
      `tip-${theme}.png`,
    );
  });
}

test("wellness note on the first day", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await pinDay(page);
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem("theme", "light");
    localStorage.removeItem("energy-planner-visit-count");
    localStorage.removeItem("energy-planner-last-visit");
  });
  await goToEnergyPlannerWithSeed(page, {
    dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
  });
  const note = page
    .getByRole("status")
    .filter({ hasText: "start here tomorrow" });
  await expect(note).toHaveScreenshot("wellness-first-day.png");
});
