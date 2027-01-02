import type { Page } from "@playwright/test";
import { goToBonsaiWithSeed } from "../utils/seed-bonsai";
import { expect, test } from "./visual-test";

const SEED = {
  activeDaysCount: 15,
  points: 100,
  ownedSpeciesIds: ["pine"],
  ownedToolIds: ["watering-can"],
  equippedBackgroundId: "misty-mountain",
};

async function openPanel(page: Page, name: string) {
  await goToBonsaiWithSeed(page, SEED);
  // Shown once the save has loaded; a click before that can be lost
  await expect(
    page.getByRole("tabpanel").getByRole("button", { name: /Pine 1/ }),
  ).toBeVisible();
  const tab = page.getByRole("tab", { name, exact: true });
  await tab.click();
  // Left focused, the tab sometimes draws its keyboard focus outline
  await tab.blur();
  return page
    .getByRole("tablist", { name: "Bonsai sections" })
    .locator("xpath=..");
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(({ page }) =>
      page.addInitScript((t) => localStorage.setItem("theme", t), theme),
    );

    for (const [name, item] of [
      ["Collection", "Pine 1"],
      ["Shop", "Juniper"],
      ["Inventory", "Watering Can"],
    ]) {
      test(`Bonsai ${name}`, async ({ page }) => {
        const panel = await openPanel(page, name);
        await expect(panel.getByText(item)).toBeVisible();
        await expect(panel).toHaveScreenshot(
          `bonsai-${name.toLowerCase()}-${theme}.png`,
        );
      });
    }

    test("Bonsai tree dialog", async ({ page }) => {
      await openPanel(page, "Collection");
      await page
        .getByRole("tabpanel")
        .getByRole("button", { name: /Pine 1/ })
        .click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("img")).toBeVisible();
      await expect(dialog).toHaveScreenshot(`bonsai-tree-${theme}.png`);
    });
  });
}

test("Bonsai shop on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const panel = await openPanel(page, "Shop");
  await expect(panel.getByText("Juniper")).toBeVisible();
  await expect(panel).toHaveScreenshot("bonsai-shop-phone.png");
});
