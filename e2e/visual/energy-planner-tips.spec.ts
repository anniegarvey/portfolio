import { DEFAULT_CAPACITY, TODAY } from "../utils/mocks";
import { goToEnergyPlannerWithSeed } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

for (const theme of ["light", "dark"] as const) {
  test(`tip in the energy check-in, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.evaluate((t) => {
      localStorage.setItem("theme", t);
      localStorage.setItem("energy-planner-tips", "on");
    }, theme);
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
    });
    await page.getByRole("button", { name: "Change" }).click();
    await expect(
      page.getByRole("dialog", { name: "Starting pace" }),
    ).toHaveScreenshot(`tip-${theme}.png`);

    const tip = page.getByRole("note", { name: "Tip" });
    await tip.getByRole("button", { name: "Don't show again" }).click();
    await expect(tip).toHaveScreenshot(`tip-dismissed-${theme}.png`);
  });
}

test("wellness note on the first day", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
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
