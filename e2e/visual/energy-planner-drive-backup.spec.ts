import { expect, type Page, test } from "@playwright/test";
import { mockStoredDayPlan } from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";

test.describe.configure({ mode: "serial" });

// The planner behind the panel shows today's date, which peeks past the
// panel's edge, so the day is pinned or the shots change with the calendar.
const PINNED_DAY = "2026-06-20";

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
  await page.clock.setFixedTime(new Date(`${PINNED_DAY}T10:00:00`));
  await seedEnergyPlannerStorage(page, {
    dayPlans: { [PINNED_DAY]: mockStoredDayPlan([]) },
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
  await page.goto("/energy-planner");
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
    await openBackup(page, theme, false);
    // Close the panel: this shot is the row of buttons under the title.
    await page.getByRole("button", { name: "Backup" }).click();
    const title = page.getByRole("heading", {
      name: "Energy Planner",
      level: 1,
    });
    await expect(title.locator("..")).toHaveScreenshot(
      `planner-header-phone-${theme}.png`,
    );
  });
}
