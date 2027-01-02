import type { Page } from "@playwright/test";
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

      await page.goto(`${PATH}/all`);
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

      await page.goto(`${PATH}/sources`);
      await expect(
        page.getByRole("heading", { name: /^Research/ }),
      ).toBeVisible();
      const sources = await makeAxeBuilder().include("main").analyze();
      expect(sources.violations).toEqual([]);

      await page.goto(`${PATH}/compare`);
      await page.getByRole("button", { name: "Monotropism" }).click();
      const compare = await makeAxeBuilder().include("main").analyze();
      expect(compare.violations).toEqual([]);
    });

    test(`scoring has no accessibility violations in the ${theme} theme`, async ({
      page,
      makeAxeBuilder,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.evaluate((t) => localStorage.setItem("theme", t), theme);

      await page.goto(`${PATH}/my-map`);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const stimming = page.getByRole("group", { name: "Stimming" });
      await stimming.getByRole("radio", { name: /^3/ }).check();
      const myMap = await makeAxeBuilder().include("main").analyze();
      expect(myMap.violations).toEqual([]);

      await page.getByRole("link", { name: "Constellation" }).click();
      const key = page.getByText("About this map");
      await key.click();
      const keyOpen = await makeAxeBuilder().include("main").analyze();
      expect(keyOpen.violations).toEqual([]);
      // It covers some of the stars
      await key.click();
      await page
        .getByRole("combobox", { name: "Find a trait" })
        .selectOption("Stimming");
      await expect(page.getByText("3 out of 4.")).toBeVisible();
      const stars = await makeAxeBuilder().include("main").analyze();
      expect(stars.violations).toEqual([]);

      await page.getByRole("link", { name: "See as lines" }).click();
      await expect(
        page.getByRole("img", { name: /^3 out of 4/ }),
      ).toBeVisible();
      const lines = await makeAxeBuilder().include("main").analyze();
      expect(lines.violations).toEqual([]);
    });
  }

  test("finds a trait by another name, opens it, and comes back to the search", async ({
    page,
  }) => {
    await page.goto(`${PATH}/all`);
    await page.getByRole("searchbox").fill("lining things up");
    await page.getByRole("link", { name: "Need for Order" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Need for Order" }),
    ).toBeVisible();

    await page.goBack();
    await expect(page.getByRole("searchbox")).toHaveValue("lining things up");
    await expect(page.getByText("1 trait shown")).toBeVisible();
  });

  test("filters with the keyboard", async ({ page }) => {
    await page.goto(`${PATH}/all`);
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
    await page.goto(`${PATH}/compare`);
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
    await page.getByRole("link", { name: "Score as a list" }).click();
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
    const choose = async (name: string) => {
      await page.getByRole("button", { name: "Save or share" }).click();
      await page.getByRole("menuitem", { name }).click();
    };
    await choose("Export as a file");
    const file = await (await download).path();

    await choose("Delete my map");
    await page.getByRole("button", { name: "Delete my map" }).click();
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);

    await page.getByLabel("Trait map file").setInputFiles(file);
    await expect(page.getByText("Imported 1 answer.")).toBeVisible();
    await expectAnswers();
  });

  test("shares a map as a link, without changing the reader's own", async ({
    page,
    makeAxeBuilder,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`${PATH}/stimming`);
    await page.getByRole("link", { name: "Score this trait" }).click();
    await page.getByRole("radio", { name: /^3/ }).check();
    await page
      .getByRole("link", { name: "See it in the constellation" })
      .click();
    await expect(page.getByRole("radio", { name: /^3/ })).toBeChecked();

    await page.getByRole("button", { name: "Save or share" }).click();
    await page.getByRole("menuitem", { name: "Share as a link" }).click();
    const link = await page.getByLabel("Your link").inputValue();
    const dialog = await makeAxeBuilder().include('[role="dialog"]').analyze();
    expect(dialog.violations).toEqual([]);
    await page.getByRole("button", { name: "Close modal" }).click();
    await expect(
      page.getByRole("button", { name: "Save or share" }),
    ).toBeFocused();

    // Someone with a map of their own opens it
    await page.getByRole("radio", { name: /^1/ }).check();
    const sent: string[] = [];
    page.on("request", (request) => sent.push(request.url()));
    await page.goto("about:blank");
    await page.goto(link);
    await expect(page.getByText(/shared as a link/)).toBeVisible();
    expect(sent.filter((url) => url.includes("1.stimming"))).toEqual([]);
    await page
      .getByRole("combobox", { name: "Find a trait" })
      .selectOption("Stimming");
    await expect(page.getByText("Their answer: 3 out of 4.")).toBeVisible();
    const shared = await makeAxeBuilder().include("main").analyze();
    expect(shared.violations).toEqual([]);

    await page.getByRole("link", { name: "See as lines" }).click();
    await expect(page.getByRole("img", { name: /^3 out of 4/ })).toBeVisible();
    await page.getByRole("button", { name: "Go to my own map" }).click();
    await expect(page.getByRole("img", { name: /^1 out of 4/ })).toBeVisible();
  });

  /** Where a trait's star is on the page. */
  const starAt = async (page: Page, id: string) => {
    const box = await page
      .getByRole("application")
      .locator(`[data-star="${id}"]`)
      .boundingBox();
    if (!box) throw new Error(`No star for ${id}`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };

  test("moves and zooms the constellation with a mouse", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    const gap = async () =>
      (await starAt(page, "strong-pattern-recognition")).x -
      (await starAt(page, "hyperfocus")).x;
    const gapBefore = await gap();
    const before = await starAt(page, "strong-pattern-recognition");
    // Wheel events drop fractions of a pixel, and zooming would magnify them
    await page.mouse.move(Math.round(before.x), Math.round(before.y));
    await page.mouse.wheel(0, -400);
    // The star under the pointer stays there, and the others spread out
    await expect.poll(gap).toBeGreaterThan(gapBefore * 1.2);
    const zoomed = await starAt(page, "strong-pattern-recognition");
    expect(zoomed.x).toBeCloseTo(before.x, 0);

    await page.mouse.down();
    await page.mouse.move(
      Math.round(before.x) + 60,
      Math.round(before.y) + 100,
      { steps: 4 },
    );
    await page.mouse.up();
    const dragged = await starAt(page, "strong-pattern-recognition");
    expect(dragged.x).toBeCloseTo(zoomed.x + 60, 0);
    // Dragging doesn't choose the star
    await expect(page).not.toHaveURL(/trait=/);

    await page.mouse.click(dragged.x, dragged.y);
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Strong Pattern Recognition",
      }),
    ).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("scores a trail of traits from the constellation", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    const star = await starAt(page, "stimming");
    await page.mouse.click(star.x, star.y);
    await page.getByRole("radio", { name: /^4/ }).check();
    await page.getByRole("button", { name: /Hyperactivity$/ }).click();
    await expect(
      page.getByRole("heading", { level: 2, name: "Hyperactivity" }),
    ).toBeFocused();
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await page.getByRole("radio", { name: /^3/ }).check();

    await page.getByRole("link", { name: "Score as a list" }).click();
    for (const [name, score] of [
      ["Stimming", /^4/],
      ["Hyperactivity", /^3/],
    ] as const) {
      await expect(
        page.getByRole("group", { name }).getByRole("radio", { name: score }),
      ).toBeChecked();
    }
  });

  test("shows that traits can be chosen, in fullscreen too", async ({
    page,
  }) => {
    await page.goto(PATH);
    const sky = page.getByRole("application");
    const star = await starAt(page, "stimming");
    await page.mouse.move(star.x, star.y);
    await expect(sky).toHaveCSS("cursor", "pointer");
    await page.mouse.move(20, 700);
    await expect(sky).toHaveCSS("cursor", "grab");

    await page.getByRole("button", { name: "Fullscreen" }).click();
    await expect(page.getByRole("combobox")).toHaveCount(0);
    const { width, height } = await page.evaluate(() => ({
      width: innerWidth,
      height: innerHeight,
    }));
    await expect
      .poll(() => sky.boundingBox())
      .toEqual({ x: 0, y: 0, width, height });
    await page.getByRole("button", { name: "Leave fullscreen" }).click();
    await expect(page.getByRole("combobox")).toBeVisible();
  });

  test("reads about a trait in the constellation, and comes back to it", async ({
    page,
    makeAxeBuilder,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    await starAt(page, "stimming");
    await page
      .getByRole("combobox", { name: "Find a trait" })
      .selectOption("Stimming");
    await page.getByRole("button", { name: /^Read more/ }).click();
    await expect(
      page.getByRole("heading", { level: 3, name: "How it can help" }),
    ).toBeVisible();
    const reading = await makeAxeBuilder().include("main").analyze();
    expect(reading.violations).toEqual([]);

    // The number goes to the source, inside the panel
    await page.getByRole("link", { name: "Source 2" }).first().click();
    await expect(page.locator("ol li").nth(1)).toBeInViewport();

    await page.getByRole("link", { name: "Open full page" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Stimming" }),
    ).toBeVisible();
    await page.goBack();
    await expect(
      page.getByRole("heading", { level: 2, name: "Stimming" }),
    ).toBeVisible();
  });

  test("prints each view on one page, in light colours", async ({ page }) => {
    await page.goto(PATH);
    await page.evaluate(() => {
      const stimming = { answer: 3, scaleVersion: 1 };
      localStorage.setItem("theme", "dark");
      localStorage.setItem(
        "trait-map-my-map",
        JSON.stringify({ format: 1, answers: { stimming } }),
      );
    });
    for (const path of [PATH, `${PATH}/my-map/lines`]) {
      await page.goto(path);
      await expect(
        page.getByRole("button", { name: "Save or share" }),
      ).toBeVisible();
      await page.emulateMedia({ media: "print" });
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toHaveText("My trait map");
      const lightness = await heading.evaluate((element) => {
        const canvas = document.createElement("canvas").getContext("2d");
        if (!canvas) return 255;
        canvas.fillStyle = getComputedStyle(element).color;
        canvas.fillRect(0, 0, 1, 1);
        return canvas.getImageData(0, 0, 1, 1).data[0];
      });
      expect(lightness).toBeLessThan(80);
      await expect(page.getByRole("banner")).toBeHidden();
      await expect(page.getByText("Stimming").first()).toBeVisible();
      const pdf = (await page.pdf({ format: "A4" })).toString("latin1");
      expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
      await page.emulateMedia({ media: null });
    }
  });

  test("stays out of search engines and the menu until launch", async ({
    page,
  }) => {
    for (const path of [
      PATH,
      `${PATH}/compare`,
      `${PATH}/my-map`,
      `${PATH}/all`,
      `${PATH}/my-map/lines`,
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

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 760 }, hasTouch: true });

    test("pinches to zoom the constellation", async ({ page }) => {
      await page.goto(PATH);
      const gap = async () =>
        (await starAt(page, "monotropism")).x -
        (await starAt(page, "impulsivity")).x;
      const before = await gap();

      // Playwright has no pinch of its own
      const devtools = await page.context().newCDPSession(page);
      const touch = (type: string, ...xs: number[]) =>
        devtools.send("Input.dispatchTouchEvent", {
          type: type as "touchStart",
          touchPoints: xs.map((x, id) => ({ x, y: 420, id })),
        });
      await touch("touchStart", 170, 220);
      await touch("touchMove", 145, 245);
      await touch("touchMove", 120, 270);
      await touch("touchEnd");
      await expect.poll(gap).toBeCloseTo(before * 3, 0);

      // One finger moves it
      const from = await starAt(page, "monotropism");
      await touch("touchStart", 200);
      await touch("touchMove", 160);
      await touch("touchMove", 120);
      await touch("touchEnd");
      const to = await starAt(page, "monotropism");
      expect(from.x - to.x).toBeGreaterThan(60);
      // The page itself is still at its usual size
      expect(await page.evaluate(() => visualViewport?.scale)).toBe(1);
    });
  });

  test("reads about a trait on a phone without sideways scrolling", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 740 });
    await page.goto(`${PATH}?trait=distractibility`);
    await page.getByRole("button", { name: /^Read more/ }).click();
    const sources = page.getByRole("heading", { level: 3, name: "Sources" });
    await expect(sources).toBeVisible();
    const sideways = await page
      .locator('[data-in-panel="true"]')
      .evaluate(({ parentElement }) =>
        parentElement
          ? parentElement.scrollWidth - parentElement.clientWidth
          : null,
      );
    expect(sideways).toBe(0);
  });

  test("fits a phone without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const path of [
      PATH,
      `${PATH}/compare`,
      `${PATH}/my-map`,
      `${PATH}/my-map/lines`,
      `${PATH}/difficulty-recognising-feelings`,
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll("main *")]
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
          .map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(overflow).toEqual([]);
    }
  });
});
