import { goToMeadowmereWithSeed } from "../utils/seed-meadowmere";
import { expect, test } from "./visual-test";

/** The quests that bring somebody to live in the yard. */
const YARD_QUESTS = [
  "room-for-two",
  "a-proper-breakfast",
  "who-ate-the-washing",
];

for (const theme of ["light", "dark"] as const) {
  test(`the yard, with something ready to collect, ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await goToMeadowmereWithSeed(page, { completedQuestIds: YARD_QUESTS });

    // One of the three already collected from, so both looks are on show.
    await page
      .getByRole("button", { name: "Collect Goat’s Milk from the goat" })
      .click();
    await expect(
      page.getByRole("button", { name: "Pet the goat" }),
    ).toBeVisible();

    const map = page.getByRole("application", {
      name: "The Vale — Meadowmere's map",
    });
    await expect(map).toHaveScreenshot(`yard-${theme}.png`);
  });
}
