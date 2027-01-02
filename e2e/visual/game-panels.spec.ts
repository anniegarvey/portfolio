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
  await page.getByRole("tab", { name, exact: true }).click();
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
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page).toHaveScreenshot(`bonsai-tree-${theme}.png`);
    });
  });
}

test("Bonsai shop on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const panel = await openPanel(page, "Shop");
  await expect(panel.getByText("Juniper")).toBeVisible();
  await expect(panel).toHaveScreenshot("bonsai-shop-phone.png");
});
