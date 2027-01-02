import { expect, test } from "./visual-test";

// Only the settings: the water is always moving
for (const theme of ["light", "dark"] as const) {
  test(`Drift settings, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/drift");
    await page.waitForLoadState("networkidle");
    const settings = page
      .locator("section")
      .filter({ has: page.getByRole("slider", { name: "Currents" }) });
    await expect(settings).toHaveScreenshot(`drift-settings-${theme}.png`);
  });
}
