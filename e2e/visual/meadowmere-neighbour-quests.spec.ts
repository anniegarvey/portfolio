import { expect, test } from "@playwright/test";
import { goToMeadowmereWithSeed } from "../utils/seed-meadowmere";

// Today's errand goes to a different neighbour each day, so the clock is
// pinned or Nessa's list would change with the calendar.
const PINNED_DAY = new Date("2026-06-20T10:00:00");

for (const theme of ["light", "dark"] as const) {
  test(`a neighbour's open and handed-in quests, ${theme}`, async ({
    page,
  }) => {
    // Tall enough for the whole dialog to fit without scrolling inside it.
    await page.setViewportSize({ width: 1280, height: 2000 });
    await page.clock.setFixedTime(PINNED_DAY);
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
