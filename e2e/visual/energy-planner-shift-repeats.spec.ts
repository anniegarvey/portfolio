import type { Page } from "@playwright/test";
import type { Activity } from "@/lib/energy-planner/schema";
import {
  mockPlannedInstance,
  mockRepeatingActivity,
  mockStoredDayPlan,
  TODAY,
} from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

const weekly: Activity = {
  ...mockRepeatingActivity,
  title: "Water plants",
  repeatConfig: { frequency: 1, unit: "weeks", nextDueDate: TODAY },
};

async function openMoveMenu(page: Page, theme: "light" | "dark") {
  await seedEnergyPlannerStorage(page, {
    activities: [weekly],
    dayPlans: {
      [TODAY]: mockStoredDayPlan([mockPlannedInstance(weekly.id)]),
    },
  });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner");
  await page.getByText("Water plants").waitFor();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Move activity" }).click();
  const menu = page.getByRole("menu");
  await menu.waitFor();
  return menu;
}

for (const theme of ["light", "dark"] as const) {
  test(`move menu for a weekly activity, ${theme}`, async ({ page }) => {
    const menu = await openMoveMenu(page, theme);
    await expect(menu).toHaveScreenshot(`shift-repeats-menu-${theme}.png`);
  });
}
