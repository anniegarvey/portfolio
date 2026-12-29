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

      await page.goto(`${PATH}/compare`);
      await page.getByRole("button", { name: "Monotropism" }).click();
      const compare = await makeAxeBuilder().include("main").analyze();
      expect(compare.violations).toEqual([]);

      await page.goto(`${PATH}/my-map`);
      const stimming = page.getByRole("group", { name: "Stimming" });
      await stimming.getByRole("radio", { name: /^3/ }).check();
      const myMap = await makeAxeBuilder().include("main").analyze();
      expect(myMap.violations).toEqual([]);
    });
  }

  test("finds a trait by another name, opens it, and comes back to the search", async ({
    page,
  }) => {
    await page.goto(PATH);
    await page.getByRole("searchbox").fill("camouflaging");
    await expect(page.getByText("1 draft hidden")).toBeVisible();
    await page.getByRole("button", { name: "Show drafts" }).click();

    await page.getByRole("link", { name: "Masking" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Masking" }),
    ).toBeVisible();
    await expect(page.getByText("This is a draft.")).toBeVisible();

    await page.goBack();
    await expect(page.getByRole("searchbox")).toHaveValue("camouflaging");
    await expect(page.getByText("1 trait shown")).toBeVisible();
  });

  test("filters with the keyboard", async ({ page }) => {
    await page.goto(PATH);
    await page.getByRole("button", { name: "Show drafts" }).click();
    await page.getByRole("searchbox").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "ADHD" })).toBeChecked();
    await expect(
      page.getByRole("link", { name: "Need for Predictability" }),
    ).toBeHidden();
    await expect(page).toHaveURL(/\?neurotype=adhd$/);
  });

  test("compares ADHD and autism with the keyboard", async ({ page }) => {
    await page.goto(PATH);
    await page.getByRole("link", { name: "Compare ADHD and autism" }).click();
    const card = page.getByRole("button", { name: "Stimming" });
    await expect(
      page.getByRole("list", { name: "Both" }).filter({ has: card }),
    ).toBeVisible();

    await card.press("Enter");
    const panel = page.getByRole("complementary", { name: "Chosen trait" });
    await expect(
      panel.getByRole("heading", { name: "Stimming" }),
    ).toBeFocused();
    await expect(
      panel.getByRole("link", { name: "Hyperactivity" }),
    ).toBeVisible();
    // One for each connected trait listed in the panel, which ends with a link
    // to the full page
    const listed = await panel.getByRole("listitem").count();
    await expect(page.locator("main path[data-contrast]")).toHaveCount(
      listed - 1,
    );

    await page.keyboard.press("Escape");
    await expect(card).toBeFocused();
    await expect(page.locator("main path[data-contrast]")).toHaveCount(0);

    await page.getByRole("button", { name: "Show as a list" }).click();
    await expect(card).toBeHidden();
    await expect(page.getByRole("link", { name: "Stimming" })).toBeVisible();
  });

  test("a phone gets the comparison as a list", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${PATH}/compare`);
    await expect(page.getByRole("link", { name: "Stimming" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Stimming" })).toBeHidden();
  });

  test("keeps my map after a reload, and after an export and import", async ({
    page,
  }) => {
    await page.goto(PATH);
    await page.getByRole("link", { name: "My map" }).click();
    const stimming = page.getByRole("group", { name: "Stimming" });
    await stimming.getByRole("radio", { name: /^0/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(stimming.getByRole("radio", { name: /^1/ })).toBeChecked();
    await page.getByLabel("How does it affect you?").selectOption("Both");
    const expectAnswers = async () => {
      await expect(stimming.getByRole("radio", { name: /^1/ })).toBeChecked();
      await expect(page.getByLabel("How does it affect you?")).toHaveValue(
        "both",
      );
    };

    await page.reload();
    await expectAnswers();

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export" }).click();
    const file = await (await download).path();

    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete my map" }).click();
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);

    await page.getByLabel("Trait map file").setInputFiles(file);
    await expect(page.getByText("Imported 1 answer.")).toBeVisible();
    await expectAnswers();
  });

  test("stays out of search engines and the menu until launch", async ({
    page,
  }) => {
    for (const path of [
      PATH,
      `${PATH}/compare`,
      `${PATH}/my-map`,
      `${PATH}/stimming`,
    ]) {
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
    for (const path of [
      PATH,
      `${PATH}/compare`,
      `${PATH}/my-map`,
      `${PATH}/difficulty-recognising-feelings`,
    ]) {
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
