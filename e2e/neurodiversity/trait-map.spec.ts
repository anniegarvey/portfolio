import { expect, test } from "../utils/accessibility-test";

const PATH = "/neurodiversity/trait-map";

test.describe("Trait map", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`has no accessibility violations in the ${theme} theme`, async ({
      page,
      makeAxeBuilder,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.evaluate((t) => {
        localStorage.setItem("theme", t);
        localStorage.setItem("trait-map-drafts", "show");
      }, theme);

      await page.goto(PATH);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(page.getByRole("link", { name: "Stimming" })).toBeVisible();
      const list = await makeAxeBuilder().include("main").analyze();
      expect(list.violations).toEqual([]);

      await page.goto(`${PATH}/stimming`);
      await expect(
        page.getByRole("link", { name: "Hyperactivity" }),
      ).toBeVisible();
      const trait = await makeAxeBuilder().include("main").analyze();
      expect(trait.violations).toEqual([]);
    });
  }

  test("finds a trait by another name, opens it, and comes back to the search", async ({
    page,
  }) => {
    await page.goto(PATH);
    await page.getByRole("searchbox").fill("RSD");
    await expect(page.getByText("1 draft hidden")).toBeVisible();
    await page.getByRole("button", { name: "Show drafts" }).click();

    await page.getByRole("link", { name: "Rejection Sensitivity" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Rejection Sensitivity" }),
    ).toBeVisible();
    await expect(page.getByText("This is a draft.")).toBeVisible();

    await page.goBack();
    await expect(page.getByRole("searchbox")).toHaveValue("RSD");
    await expect(page.getByText("1 trait shown")).toBeVisible();
  });

  test("filters with the keyboard", async ({ page }) => {
    await page.goto(PATH);
    await page.getByRole("button", { name: "Show drafts" }).click();
    await page.getByRole("searchbox").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "ADHD" })).toBeChecked();
    await expect(page.getByRole("link", { name: "Eye Contact" })).toBeHidden();
    await expect(page).toHaveURL(/\?neurotype=adhd$/);
  });

  test("stays out of search engines and the menu until launch", async ({
    page,
  }) => {
    for (const path of [PATH, `${PATH}/stimming`]) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        "noindex, nofollow",
      );
    }
    await page.goto("/");
    await expect(page.locator(`a[href="${PATH}"]`)).toHaveCount(0);
  });

  test("a trait that doesn't exist is not found", async ({ page }) => {
    const response = await page.goto(`${PATH}/no-such-trait`);
    expect(response?.status()).toBe(404);
  });

  test("fits a phone without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(PATH);
    await page.getByRole("button", { name: "Show drafts" }).click();
    for (const path of [PATH, `${PATH}/difficulty-recognising-feelings`]) {
      await page.goto(path);
      await expect(page.getByText(/Includes \d+ draft/)).toBeVisible();
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll("main *")]
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
          .map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(overflow).toEqual([]);
    }
  });
});
