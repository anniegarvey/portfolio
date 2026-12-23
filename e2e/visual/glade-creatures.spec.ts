import { TODAY } from "../utils/mocks";
import { makeGladeGameState } from "../utils/seed-glade";
import { expect, test } from "./visual-test";

// The Collection, with a common, an uncommon and a rare from each of the pond,
// night and woodland sets beside creatures still waiting to be met.
const GLADE_STATE = JSON.stringify({
  ...makeGladeGameState({
    residents: [
      "duckling",
      "kingfisher",
      "lilyback",
      "pipistrelle",
      "dormouse",
      "starcub",
      "snail",
      "toad",
      "capling",
    ].map((speciesId, i) => ({ speciesId, x: 10 + i * 10, y: 75 })),
  }),
  lastAdvanceDate: TODAY,
});

for (const theme of ["light", "dark"] as const) {
  test(`glade collection, ${theme} theme`, async ({ page }) => {
    await page.goto("/glade", { waitUntil: "domcontentloaded" });
    await page.evaluate(
      ({ state, theme }) => {
        localStorage.setItem("glade-game-state", state);
        localStorage.setItem("theme", theme);
      },
      { state: GLADE_STATE, theme },
    );
    await page.reload();
    await page.getByRole("tab", { name: "Collection" }).click();
    await expect(
      page.getByRole("button", { name: /Capling rare/ }),
    ).toBeVisible();
    await expect(page.getByRole("tabpanel")).toHaveScreenshot(
      `glade-collection-${theme}.png`,
    );
  });
}
