import { goToMeadowmereWithSeed } from "../utils/seed-meadowmere";
import { expect, test } from "./visual-test";

for (const theme of ["light", "dark"] as const) {
  test(`a neighbour's open and handed-in quests, ${theme}`, async ({
    page,
  }) => {
    // Tall enough for the whole dialog to fit without scrolling inside it.
    await page.setViewportSize({ width: 1280, height: 2000 });
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await goToMeadowmereWithSeed(page, {
      completedQuestIds: [
        "a-bed-for-parsnips",
        "down-to-the-riverbank",
        "clay-for-the-kiln",
        "a-posy-for-the-inn",
        "sweet-on-you",
        "the-harvest-table",
      ],
      unlockedSiteIds: ["hedgerow", "riverbank", "stonewood"],
    });

    await page.getByRole("button", { name: "Call on Nessa" }).click();
    const dialog = page.getByRole("dialog", { name: "Nessa" });
    // The newest hand-in, opened to show what it asked for.
    await dialog.getByText("What Nessa asked for").first().click();

    await expect(dialog).toHaveScreenshot(`neighbour-quests-${theme}.png`);
  });
}
