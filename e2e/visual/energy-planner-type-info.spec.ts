import { expect, type Page, test } from "@playwright/test";
import { DEFAULT_CAPACITY, TODAY } from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";

test.describe.configure({ mode: "serial" });

async function openPlanner(page: Page, theme: "light" | "dark") {
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00`));
  await seedEnergyPlannerStorage(page, {
    dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
  });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner");
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  test(`what an energy type covers, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1200 });
    await openPlanner(page, theme);
    const table = page.getByRole("table", { name: "Energy Usage vs Capacity" });
    await table.getByRole("button", { name: "About Executive" }).click();
    await expect(page.getByText(/^Planning, deciding/)).toBeVisible();
    // The table plus the popover hanging below it
    const box = await table.boundingBox();
    if (!box) throw new Error("usage table not laid out");
    await expect(page).toHaveScreenshot(`type-info-${theme}.png`, {
      clip: { x: box.x, y: box.y, width: box.width, height: box.height + 200 },
    });
  });

  test(`usage key opened on a phone, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPlanner(page, theme);
    await page.getByRole("button", { name: "More" }).click();
    const table = page.getByRole("table", { name: "Energy Usage vs Capacity" });
    await expect(page.getByText(/whole bar is 100 spoons/)).toBeVisible();
    const box = await table.boundingBox();
    if (!box) throw new Error("usage table not laid out");
    await expect(page).toHaveScreenshot(`usage-key-phone-${theme}.png`, {
      clip: { x: 0, y: box.y - 8, width: 390, height: box.height + 160 },
    });
  });

  test(`description field for an energy type, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1600 });
    await openPlanner(page, theme);
    await page.getByRole("button", { name: "Edit Capacity" }).click();
    await page.getByRole("button", { name: "Manage Energy Types" }).click();
    await page.getByRole("button", { name: "Edit Social" }).click();
    const editor = page.getByRole("dialog", { name: "Edit Energy Type" });
    const field = editor.getByLabel("Description").locator("..");
    await expect(field).toHaveScreenshot(`type-description-${theme}.png`);
  });
}
