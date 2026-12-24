import { test } from "@playwright/test";
import { seedEnergyPlannerStorage } from "../../utils/seed-storage";

test("the main planner page syncs with Google Drive once connected", async ({
  page,
}) => {
  await page.route("**/api/backup/config", (route) =>
    route.fulfill({ json: { enabled: true, clientId: "test-client" } }),
  );
  await page.route("https://accounts.google.com/**", (route) => route.abort());
  await page.route("https://www.googleapis.com/**", (route) => route.abort());
  await seedEnergyPlannerStorage(page, {});
  await page.evaluate(() => {
    localStorage.setItem("drive-backup", JSON.stringify({ connected: true }));
    localStorage.setItem(
      "drive-backup-token",
      JSON.stringify({ token: "test", expiresAt: Date.now() + 3_600_000 }),
    );
  });

  const driveRequest = page.waitForRequest("https://www.googleapis.com/**");
  await page.goto("/energy-planner");
  await driveRequest;
});
