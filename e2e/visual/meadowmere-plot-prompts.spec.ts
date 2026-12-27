import { gameStatus } from "../utils/game-status";
import { goToMeadowmereWithSeed } from "../utils/seed-meadowmere";
import { expect, test } from "./visual-test";

for (const theme of ["light", "dark"] as const) {
  test(`a growing plot says when it will be ripe, ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await goToMeadowmereWithSeed(page, {
      plots: [{ cropId: "parsnip", plantedDaysAgo: 0 }],
    });

    // Used rather than focused: the capture hides the map, and a prompt that
    // came from focus goes with it. The farmer stays where they are.
    await page.getByRole("button", { name: "Water Parsnip in Plot 1" }).click();
    const prompt = gameStatus(page);
    await expect(prompt).toContainText("Ripe in 2 days.");

    await expect(prompt).toHaveScreenshot(`growing-plot-${theme}.png`);
  });
}
