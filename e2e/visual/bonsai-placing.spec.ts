import { goToBonsaiWithSeed } from "../utils/seed-bonsai";
import { expect, test } from "./visual-test";

for (const theme of ["light", "dark"] as const) {
  test(`choosing a spot for a seed, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await goToBonsaiWithSeed(page, { ownedSpeciesIds: ["maple"] });
    await page.getByRole("button", { name: /place in garden/i }).click();
    const garden = page.locator("[data-placing]");
    await expect(garden).toHaveScreenshot(`bonsai-placing-${theme}.png`);
  });
}
