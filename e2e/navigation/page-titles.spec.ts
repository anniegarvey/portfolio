import { expect, test } from "@playwright/test";

const SITE = "Annie Garvey";

// Every title must be different, so tabs, bookmarks, history and screen readers
// can tell the pages apart.
const TITLES = {
  "/bonsai": "Bonsai Garden",
  "/bonsai?demo=1": "Bonsai Garden demo",
  "/glade": "Creature Glade",
  "/meadowmere": "Meadowmere",
  "/drift": "Drift",
  "/colour-palette": "Colour Palette",
  "/energy-planner": "Energy Planner",
  "/energy-planner/settings": "Settings · Energy Planner",
  "/energy-planner/wellness": "Wellness Trends · Energy Planner",
  "/projects/bonsai": "Bonsai Garden case study",
  "/projects/energy-planner": "Energy Planner case study",
};

test.describe("Page titles", () => {
  for (const [path, title] of Object.entries(TITLES)) {
    test(`${path} is titled "${title}"`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(`${title}·|·${SITE}`);
    });
  }

  test("the title changes when following a link", async ({ page }) => {
    await page.goto("/energy-planner/settings");
    await page
      .getByRole("main")
      .getByRole("link", { name: "Energy Planner", exact: true })
      .click();

    await expect(page).toHaveURL("/energy-planner");
    await expect(page).toHaveTitle(`Energy Planner·|·${SITE}`);
  });
});
