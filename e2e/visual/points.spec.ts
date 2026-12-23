import type { Page } from "@playwright/test";
import {
  mockOneOffActivity,
  mockPlannedInstance,
  mockStoredDayPlan,
  TODAY,
} from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

async function openPlanner(page: Page, theme: "light" | "dark") {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedEnergyPlannerStorage(page, {
    activities: [mockOneOffActivity],
    dayPlans: {
      [TODAY]: mockStoredDayPlan([mockPlannedInstance(mockOneOffActivity.id)]),
    },
  });
  await page.evaluate((t) => {
    localStorage.setItem("theme", t);
    localStorage.setItem("energy-planner-points", "120");
  }, theme);
  await page.goto("/energy-planner");
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  test(`points explainer, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    const trigger = page
      .getByRole("button", { name: "120 points" })
      .filter({ visible: true });
    await trigger.click();
    const popover = page
      .getByRole("status")
      .filter({ hasText: "Finish an activity" });
    await expect(popover).toBeVisible();
    const a = await trigger.boundingBox();
    const b = await popover.boundingBox();
    if (!(a && b)) throw new Error("points explainer not on screen");
    const left = Math.min(a.x, b.x) - 8;
    const top = a.y - 8;
    await expect(page).toHaveScreenshot(`points-explainer-${theme}.png`, {
      clip: {
        x: left,
        y: top,
        width: Math.max(a.x + a.width, b.x + b.width) + 8 - left,
        height: b.y + b.height + 8 - top,
      },
    });
  });

  test(`points toast, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    await page.getByRole("button", { name: "Mark as done" }).click();
    const toast = page
      .getByRole("status")
      .filter({ hasText: "+48 points" })
      .locator("> div");
    await expect(toast).toBeVisible();
    await expect(toast).toHaveScreenshot(`points-toast-${theme}.png`);
  });
}
