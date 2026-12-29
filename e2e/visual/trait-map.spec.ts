import { expect, test } from "./visual-test";

// Visual snapshot tests are sensitive to concurrent server load; run this
// file sequentially so renders are stable across the full suite.
test.describe.configure({ mode: "serial" });

const PATH = "/neurodiversity/trait-map";

for (const theme of ["light", "dark"] as const) {
  test.describe(`trait map, ${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.evaluate((t) => {
        localStorage.setItem("theme", t);
        localStorage.setItem("trait-map-drafts", "show");
      }, theme);
    });

    // Narrowed to a few traits, so editing the others doesn't change it
    test("filtered list", async ({ page }) => {
      await page.goto(`${PATH}?query=interests`);
      await expect(
        page.getByRole("link", { name: "Special Interests" }),
      ).toBeVisible();
      await expect(page.locator("main > div").last()).toHaveScreenshot(
        `trait-map-list-${theme}.png`,
      );
    });

    test("a trait", async ({ page }) => {
      await page.goto(`${PATH}/time-blindness`);
      await expect(page.getByText(/Includes \d+ draft/)).toBeVisible();
      await expect(page.locator("main")).toHaveScreenshot(
        `trait-map-trait-${theme}.png`,
      );
    });

    test("strategies", async ({ page }) => {
      await page.goto(`${PATH}/need-for-predictability`);
      await expect(
        page.locator("section", {
          has: page.getByRole("heading", { name: "Strategies that can help" }),
        }),
      ).toHaveScreenshot(`trait-map-strategies-${theme}.png`);
    });

    // Only one trait, its connections and an unconnected one, so editing the
    // others doesn't change it
    test("comparison", async ({ page }) => {
      await page.evaluate(() =>
        localStorage.setItem("trait-map-drafts", "hide"),
      );
      await page.goto(`${PATH}/compare`);
      await page.getByRole("button", { name: "Monotropism" }).click();
      await page.addStyleTag({
        content: `
          main :is(section, li):has([data-trait]):not(:has(
            [aria-pressed="true"], [data-related="true"], [data-trait="hyperactivity"]
          )) { display: none; }
        `,
      });
      await expect(page.locator("main path[data-contrast]")).toHaveCount(3);
      const map = page.getByRole("complementary").locator("..");
      await expect(map).toHaveScreenshot(`trait-map-compare-${theme}.png`);
    });

    test.describe("phone", () => {
      test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

      test("filtered list", async ({ page }) => {
        await page.goto(`${PATH}?query=interests`);
        await expect(
          page.getByRole("link", { name: "Special Interests" }),
        ).toBeVisible();
        await expect(page.locator("main")).toHaveScreenshot(
          `trait-map-phone-list-${theme}.png`,
        );
      });
    });
  });
}
