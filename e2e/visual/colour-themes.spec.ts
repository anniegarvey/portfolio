import type { Page } from "@playwright/test";
import {
  mockOneOffActivity,
  mockPlannedInstance,
  mockRepeatingActivity,
  mockStoredDayPlan,
  TODAY,
} from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

const LABEL = "Theme and colours";

async function openPlanner(page: Page, theme: "light" | "dark") {
  await seedEnergyPlannerStorage(page, {
    activities: [mockOneOffActivity, mockRepeatingActivity],
    dayPlans: {
      [TODAY]: mockStoredDayPlan([mockPlannedInstance(mockOneOffActivity.id)]),
    },
  });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner");
  await page.getByText(mockOneOffActivity.title).waitFor();
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  // Cocoa tints every surface. Clear sets light and dark apart.
  for (const preset of ["Cocoa", "Clear"]) {
    test(`day plan in ${preset}, ${theme}`, async ({ page }) => {
      await openPlanner(page, theme);
      await page.getByRole("button", { name: LABEL }).click();
      await page.getByRole("radio", { name: preset }).check();
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("selected-activities")).toHaveScreenshot(
        `day-plan-${preset.toLowerCase()}-${theme}.png`,
      );
    });
  }

  test(`colour theme panel, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    await page.getByRole("button", { name: LABEL }).click();
    const panel = page.getByRole("dialog", { name: LABEL });
    await panel.getByRole("radio", { name: "Sea glass" }).check();
    await panel.getByLabel("Main colour").fill("#e0a030");
    await expect(panel).toHaveScreenshot(`theme-panel-${theme}.png`);
  });
}

test("colour theme panel in the phone menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPlanner(page, "light");
  await page.getByRole("button", { name: "Toggle navigation menu" }).click();
  await page.getByRole("button", { name: LABEL }).click();
  // Only the panel: the menu behind it changes with every new link
  await expect(page.getByRole("dialog", { name: LABEL })).toHaveScreenshot(
    "theme-panel-phone.png",
  );
});
