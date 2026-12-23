import type { Page } from "@playwright/test";
import { goToEnergyPlannerWithSeed } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });
// Someone new, who hasn't seen the welcome screens
test.use({ storageState: { cookies: [], origins: [] } });

const SCREENS = [
  "Your energy is limited",
  "Your kinds of energy",
  "Your times of day",
  "How a day works",
  "Points, games, and your data",
];

async function openIntro(page: Page, theme: "light" | "dark") {
  await page.goto("/");
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await goToEnergyPlannerWithSeed(page, {});
  await page.getByRole("dialog", { name: SCREENS[0] }).waitFor();
}

for (const theme of ["light", "dark"] as const) {
  test(`welcome screens, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openIntro(page, theme);
    for (const [i, title] of SCREENS.entries()) {
      const dialog = page.getByRole("dialog", { name: title });
      await expect(dialog).toHaveScreenshot(`intro-${i + 1}-${theme}.png`);
      if (i < SCREENS.length - 1) {
        await dialog.getByRole("button", { name: "Next", exact: true }).click();
      }
    }
  });
}
