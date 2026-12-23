import type { Page } from "@playwright/test";
import { DEFAULT_CAPACITY, TODAY } from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

async function openSettings(page: Page, theme: "light" | "dark") {
  await seedEnergyPlannerStorage(page, {
    dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
  });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner/settings");
  await page.getByRole("heading", { name: "Settings" }).waitFor();
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  test(`planner settings, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1100 });
    await openSettings(page, theme);
    await expect(page.getByRole("main")).toHaveScreenshot(
      `settings-${theme}.png`,
    );
  });
}

test("planner settings on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 1400 });
  await openSettings(page, "light");
  await expect(page.getByRole("main")).toHaveScreenshot("settings-phone.png");
});
