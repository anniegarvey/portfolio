import { goToMeadowmereWithSeed } from "../utils/seed-meadowmere";
import { expect, test } from "./visual-test";

for (const theme of ["light", "dark"] as const) {
  test(`the river, with Isla, her jetty and the otter, ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await goToMeadowmereWithSeed(page, {
      completedQuestIds: [
        "a-light-on-the-river",
        "mending-the-jetty",
        "what-the-otter-wants",
      ],
      unlockedSiteIds: ["hedgerow", "riverbank", "fen", "jetty"],
    });

    // The otter lies west of the bank, so this has the farmer face left too.
    await page.getByRole("button", { name: "Say hello to the otter" }).click();

    const map = page.getByRole("application", {
      name: "The Vale — Meadowmere's map",
    });
    await expect(map).toHaveScreenshot(`river-${theme}.png`);
  });
}
