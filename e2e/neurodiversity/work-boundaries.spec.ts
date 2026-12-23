import { expect, test } from "../utils/accessibility-test";

const PATH = "/neurodiversity/work-boundaries";
const PHONE = { width: 390, height: 844 };

test.describe("Work boundaries", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`has no accessibility violations in the ${theme} theme`, async ({
      page,
      makeAxeBuilder,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.evaluate((t) => localStorage.setItem("theme", t), theme);
      await page.goto(PATH);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

      const results = await makeAxeBuilder().include("main").analyze();
      expect(results.violations).toEqual([]);
    });
  }

  test("every internal link has somewhere to go", async ({ page }) => {
    await page.goto(PATH);

    const broken = await page
      .locator('main a[href^="#"]')
      .evaluateAll((links) =>
        links
          .map((link) => link.getAttribute("href")?.slice(1) ?? "")
          .filter((id) => !document.getElementById(id)),
      );
    expect(broken).toEqual([]);
  });

  test("hovering a link previews its section, and the pointer can move onto it", async ({
    page,
  }) => {
    await page.goto(PATH);
    const preview = page.getByTestId("link-preview");

    await page.getByRole("link", { name: "strengths", exact: true }).hover();
    await expect(preview).toContainText("I learn technical systems quickly");

    await preview.hover();
    await page.waitForTimeout(400);
    await expect(preview).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(preview).toBeHidden();
  });

  test("keyboard focus previews a link and Enter follows it", async ({
    page,
  }) => {
    await page.goto(PATH);
    const preview = page.getByTestId("link-preview");

    await page.getByRole("link", { name: "Home", exact: true }).first().focus();
    const link = page.getByRole("link", { name: "strengths", exact: true });
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press("Tab");
      if (await link.evaluate((el) => el === document.activeElement)) break;
    }
    await expect(link).toBeFocused();
    await expect(preview).toContainText("Strengths");

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#strengths$/);
    await expect(preview).toBeHidden();
    await expect(
      page.getByRole("heading", { name: "Strengths" }),
    ).toBeInViewport();
  });

  test("copies a link to a section", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(PATH);

    await page.getByRole("button", { name: "Copy link to Masking" }).click();
    await expect(page.getByText("Link copied")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
      /work-boundaries#t-masking$/,
    );
  });
});

test.describe("Work boundaries on a phone", () => {
  test.use({ viewport: PHONE, hasTouch: true });

  test("a tap previews in a sheet that can preview further links, then jumps", async ({
    page,
    makeAxeBuilder,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);

    await page.getByRole("link", { name: "special interests" }).first().tap();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toHaveAccessibleName("Special interests");
    await expect(page.getByTestId("link-preview")).toBeHidden();

    const results = await makeAxeBuilder().include('[role="dialog"]').analyze();
    expect(results.violations).toEqual([]);

    await sheet.getByRole("link", { name: "monotropism" }).tap();
    await expect(sheet).toHaveAccessibleName("Monotropism and hyperfocus");

    await sheet.getByRole("button", { name: "Go to section" }).tap();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/#t-monotropism-and-hyperfocus$/);
    const term = page.locator("#t-monotropism-and-hyperfocus");
    await expect(term).toBeInViewport();
    await expect(term).toBeFocused();
  });

  test("the menu has no accessibility violations and fits a narrow phone", async ({
    page,
    makeAxeBuilder,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.goto(PATH);
    await page.getByRole("button", { name: "Toggle navigation menu" }).tap();

    const group = page.getByRole("button", { name: "Neurodiversity" });
    expect(await group.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
      0,
    );
    const results = await makeAxeBuilder().include('[role="dialog"]').analyze();
    expect(results.violations).toEqual([]);
  });

  test("closing the sheet keeps the reader's place", async ({ page }) => {
    await page.goto(PATH);
    const link = page.getByRole("link", { name: "special interests" }).first();
    await link.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);

    await link.tap();
    await page.getByRole("button", { name: "Close preview" }).tap();
    await expect(page.getByRole("dialog")).toBeHidden();
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    await expect(link).toBeFocused();
  });

  test("the browser's Back button returns to where the jump started", async ({
    page,
  }) => {
    await page.goto(PATH);
    const link = page.getByRole("link", { name: "special interests" }).first();
    await link.scrollIntoViewIfNeeded();
    await link.tap();
    await page.getByRole("button", { name: "Go to section" }).tap();
    await expect(page.locator("#t-special-interests")).toBeInViewport();

    await page.goBack();
    await expect(link).toBeInViewport();
  });

  test("the page never scrolls sideways", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(PATH);
    const overflow = await page
      .locator("main")
      .evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBe(0);
  });
});
