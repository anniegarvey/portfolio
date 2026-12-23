import { goToMeadowmereWithSeed } from "../utils/seed-meadowmere";
import { expect, test } from "./visual-test";

for (const theme of ["light", "dark"] as const) {
  test(`how to play lists the forage sites, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1400 });
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await goToMeadowmereWithSeed(page);

    await page.getByRole("button", { name: "How to play" }).click();
    const dialog = page.getByRole("dialog", { name: "How to play" });

    await expect(dialog).toHaveScreenshot(`how-to-play-sites-${theme}.png`);
  });

  test(`tapping an asked-for item says where it comes from, ${theme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1400 });
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await goToMeadowmereWithSeed(page, {
      completedQuestIds: ["a-bed-for-parsnips"],
      inventory: { acorn: 1 },
    });

    await page.getByRole("button", { name: "Call on Bram" }).click();
    const dialog = page.getByRole("dialog", { name: "Bram" });
    await dialog.getByRole("button", { name: /Acorn/ }).click();
    await expect(dialog.getByText("Forage it at The Hedgerow.")).toBeVisible();

    await expect(dialog).toHaveScreenshot(`item-source-${theme}.png`);
  });
}
