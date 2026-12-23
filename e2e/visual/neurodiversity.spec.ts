import { expect, test } from "./visual-test";

// Visual snapshot tests are sensitive to concurrent server load; run this
// file sequentially so renders are stable across the full suite.
test.describe.configure({ mode: "serial" });

const PATH = "/neurodiversity/work-boundaries";

for (const theme of ["light", "dark"] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.evaluate((t) => localStorage.setItem("theme", t), theme);
      await page.goto(PATH);
      await page.waitForLoadState("networkidle");
    });

    test("projects menu", async ({ page }) => {
      await page.getByRole("button", { name: "Projects" }).hover();
      const menu = page
        .getByRole("list", { name: "Neurodiversity" })
        .locator("xpath=../..");
      await expect(menu).toHaveScreenshot(`projects-menu-${theme}.png`);
    });

    test("link preview", async ({ page }) => {
      await page.getByRole("link", { name: "strengths", exact: true }).hover();
      await expect(page.getByTestId("link-preview")).toHaveScreenshot(
        `link-preview-${theme}.png`,
      );
    });

    test.describe("phone", () => {
      test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

      test("title and at a glance", async ({ page }) => {
        const header = page.locator("main > div").first();
        await expect(header).toHaveScreenshot(`phone-header-${theme}.png`);
      });

      test("menu", async ({ page }) => {
        await page
          .getByRole("button", { name: "Toggle navigation menu" })
          .tap();
        await expect(page.getByRole("dialog")).toHaveScreenshot(
          `phone-menu-${theme}.png`,
        );
      });

      test("preview sheet", async ({ page }) => {
        await page
          .getByRole("link", { name: "special interests" })
          .first()
          .tap();
        await expect(page.getByRole("dialog")).toHaveScreenshot(
          `preview-sheet-${theme}.png`,
        );
      });
    });
  });
}
