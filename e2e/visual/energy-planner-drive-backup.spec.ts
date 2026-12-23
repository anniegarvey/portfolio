import type { Page } from "@playwright/test";
import { mockStoredDayPlan, TODAY } from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

async function openBackup(
  page: Page,
  theme: "light" | "dark",
  connected: boolean,
) {
  // Drive backup shows only once the server has a Google client ID.
  await page.route("**/api/backup/config", (route) =>
    route.fulfill({ json: { enabled: true, clientId: "test-client" } }),
  );
  await page.route("https://accounts.google.com/**", (route) => route.abort());
  await seedEnergyPlannerStorage(page, {
    dayPlans: { [TODAY]: mockStoredDayPlan([]) },
  });
  await page.evaluate(
    ([t, c]) => {
      localStorage.setItem("theme", t as string);
      if (c) {
        localStorage.setItem(
          "drive-backup",
          JSON.stringify({
            connected: true,
            lastBackupAt: new Date(Date.now() - 5 * 60_000).toISOString(),
          }),
        );
      }
    },
    [theme, connected],
  );
  // Backup lives on the planner's settings page
  await page.goto("/energy-planner/settings");
  await page.getByRole("button", { name: "Backup" }).click();
  await page.waitForLoadState("networkidle");
  return page.getByRole("status").filter({ hasText: "Google Drive" });
}

for (const theme of ["light", "dark"] as const) {
  test(`drive backup, not connected, ${theme}`, async ({ page }) => {
    const panel = await openBackup(page, theme, false);
    await expect(panel).toHaveScreenshot(`drive-connect-${theme}.png`);
  });

  test(`drive backup, connected, ${theme}`, async ({ page }) => {
    const panel = await openBackup(page, theme, true);
    await expect(panel).toContainText("5 minutes ago");
    await expect(panel).toHaveScreenshot(`drive-connected-${theme}.png`);
  });

  test(`planner header on a phone, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await seedEnergyPlannerStorage(page, {
      dayPlans: { [TODAY]: mockStoredDayPlan([]) },
    });
    await page.evaluate((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/energy-planner");
    await page.waitForLoadState("networkidle");
    // The row of links under the title
    const title = page.getByRole("heading", {
      name: "Energy Planner",
      level: 1,
    });
    await expect(title.locator("..")).toHaveScreenshot(
      `planner-header-phone-${theme}.png`,
    );
  });
}

// A phone, not a narrow desktop window: only mobile browsers widen the
// window to fit an overflowing popover, which hid half the panel (#244).
test.describe("on a phone", () => {
  test.use({
    viewport: { width: 412, height: 915 },
    isMobile: true,
    hasTouch: true,
  });

  for (const theme of ["light", "dark"] as const) {
    test(`backup panel stays on screen, ${theme}`, async ({ page }) => {
      const panel = await openBackup(page, theme, false);
      const box = await panel.boundingBox();
      const pageWidth = await page.evaluate(
        () => document.documentElement.clientWidth,
      );
      expect(box && box.x + box.width).toBeLessThanOrEqual(pageWidth);
      // Just the header and the panel, not the planner further down.
      await expect(page).toHaveScreenshot(`backup-panel-phone-${theme}.png`, {
        clip: { x: 0, y: 0, width: 412, height: 480 },
      });
    });
  }
});
