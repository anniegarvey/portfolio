import { goToBonsaiWithSeed } from "../utils/seed-bonsai";
import { expect, test } from "./visual-test";

// Phone-sized, where the line wraps
test.use({ viewport: { width: 390, height: 844 } });

for (const theme of ["light", "dark"] as const) {
  test(`when a watered tree will grow, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await goToBonsaiWithSeed(page, { activeDaysCount: 3, lastWateredDay: 3 });
    await page.getByRole("button", { name: /click to tend/i }).click();
    const status = page.getByText(/^Watered\. It will grow/);
    await expect(status).toHaveScreenshot(`bonsai-watered-${theme}.png`);
  });
}
