import type { Page } from "@playwright/test";
import { expect, test } from "./visual-test";

// Visual snapshot tests are sensitive to concurrent server load; run this
// file sequentially so renders are stable across the full suite.
test.describe.configure({ mode: "serial" });

const PATH = "/neurodiversity/trait-map";

/** One trait with an answer from before its scale changed, and one without. */
async function openMyMap(page: Page) {
  await page.evaluate(() => {
    localStorage.setItem("trait-map-drafts", "hide");
    localStorage.setItem(
      "trait-map-my-map",
      JSON.stringify({
        format: 1,
        answers: { stimming: { answer: 3, scaleVersion: 99, effect: "both" } },
      }),
    );
  });
  await page.goto(`${PATH}/my-map`);
  await page.addStyleTag({
    content: `
      main section:not([aria-labelledby="group-sensory"]),
      section[aria-labelledby="group-sensory"] > div:has(fieldset):not(:has(
        a[href$="/stimming"], a[href$="/eye-contact-differences"], a[href$="/touch-sensitivity"]
      )) { display: none; }
      main div:has(> [role="status"] + button),
      #group-sensory + p { visibility: hidden; }
    `,
  });
  await expect(
    page
      .getByRole("group", { name: "Stimming" })
      .getByRole("radio", { name: /^3/ }),
  ).toBeChecked();
}

/** A strong pair, so a link shows, and each kind of effect. */
async function saveAnswers(page: Page, twos: string[] = []) {
  await page.evaluate((ids) => {
    localStorage.setItem("trait-map-drafts", "hide");
    const answers = {
      hyperfocus: { answer: 4, scaleVersion: 1, effect: "both" },
      monotropism: { answer: 4, scaleVersion: 1, effect: "helps" },
      distractibility: { answer: 3, scaleVersion: 1, effect: "hard" },
      impulsivity: { answer: 1, scaleVersion: 1, effect: "depends" },
      stimming: { answer: 2, scaleVersion: 1 },
      "touch-sensitivity": { answer: 0, scaleVersion: 1 },
      ...Object.fromEntries(
        ids.map((id) => [id, { answer: 2, scaleVersion: 1 }]),
      ),
    };
    localStorage.setItem(
      "trait-map-my-map",
      JSON.stringify({ format: 1, answers }),
    );
  }, twos);
}

const CROWDED = [
  "eye-contact-differences",
  "misophonia",
  "need-for-personal-space",
  "sensory-seeking",
  "demand-avoidance",
  "need-for-predictability",
  "strong-pattern-recognition",
];

async function openConstellation(page: Page, isScored = true) {
  if (isScored) await saveAnswers(page);
  await page.goto(PATH);
  await expect(
    page.getByRole("application").locator('[data-star="hyperfocus"]'),
  ).toBeVisible();
}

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
      await page.goto(`${PATH}/all?query=interests`);
      await expect(
        page.getByRole("link", { name: "Special Interests" }),
      ).toBeVisible();
      // The sticky filters get their own layer, which the browser rounds up or
      // down a pixel depending on timing
      await page.addStyleTag({
        content: `main div:has(> div input[type="search"]) { position: static; }`,
      });
      await expect(page.locator("main > div").last()).toHaveScreenshot(
        `trait-map-list-${theme}.png`,
      );
    });

    test("a trait", async ({ page }) => {
      await page.goto(`${PATH}/out-of-sight`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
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

    // Only one trait's own sources and no counts, so adding others doesn't change it.
    // Visited links can't show, as this browser keeps no history.
    test("sources", async ({ page }) => {
      await page.goto(`${PATH}/sources`);
      await page.addStyleTag({
        content: `
          main section li:not(:has(
            span > span:only-child > a[href$="/misophonia"]
          )), main h2 span { display: none; }
        `,
      });
      await expect(page.locator("main > div").last()).toHaveScreenshot(
        `trait-map-sources-${theme}.png`,
      );
    });

    // Only one trait, its connections and an unconnected one, so editing the
    // others doesn't change it
    test("comparison", async ({ page }) => {
      await page.evaluate(() =>
        localStorage.setItem("trait-map-drafts", "hide"),
      );
      await page.goto(`${PATH}/compare`);
      await page.getByRole("button", { name: "Monotropism" }).click();
      // The browser only sometimes gives the side panel its own layer, which
      // shifts its text by a pixel. This gives it one every time
      await page.addStyleTag({
        content: `
          main aside { will-change: transform; }
          main :is(section, li):has([data-trait]):not(:has(
            [aria-pressed="true"], [data-related="true"], [data-trait="hyperactivity"]
          )) { display: none; }
        `,
      });
      await expect(page.locator("main path[data-contrast]")).toHaveCount(6);
      const map = page.getByRole("complementary").locator("..");
      await expect(map).toHaveScreenshot(`trait-map-compare-${theme}.png`);
    });

    // Only three traits and no counts, so reviewing others doesn't change it
    test("my map", async ({ page }) => {
      await openMyMap(page);
      await expect(page.locator("main > div").last()).toHaveScreenshot(
        `trait-map-my-map-${theme}.png`,
      );
    });

    test("first visit", async ({ page }) => {
      await openConstellation(page, false);
      await expect(page.locator("main")).toHaveScreenshot(
        `trait-map-first-visit-${theme}.png`,
      );
    });

    test("about the map", async ({ page }) => {
      await openConstellation(page);
      const about = page.locator("main details");
      await about.getByText("About this map").click();
      await expect(about).toHaveScreenshot(`trait-map-about-${theme}.png`);
    });

    test("constellation", async ({ page }) => {
      await openConstellation(page);
      await expect(page.locator("main")).toHaveScreenshot(
        `trait-map-constellation-${theme}.png`,
      );
    });

    test("scoring a trait in the constellation", async ({ page }) => {
      await openConstellation(page);
      await page
        .getByRole("combobox", { name: "Find a trait" })
        .selectOption("Hyperfocus");
      await expect(page.getByRole("radio", { name: /^4/ })).toBeChecked();
      await expect(page.locator("main")).toHaveScreenshot(
        `trait-map-constellation-score-${theme}.png`,
      );
    });

    test("reading in the constellation", async ({ page }) => {
      await openConstellation(page);
      await page
        .getByRole("combobox", { name: "Find a trait" })
        .selectOption("Hyperfocus");
      await page.getByRole("button", { name: /^Read more/ }).click();
      await expect(page.getByText("Also called:")).toBeVisible();
      await expect(page.locator("main")).toHaveScreenshot(
        `trait-map-constellation-reading-${theme}.png`,
      );
    });

    test("saving and sharing", async ({ page }) => {
      await openConstellation(page);
      await page.getByRole("button", { name: "Save or share" }).click();
      await expect(page.getByRole("menu")).toHaveScreenshot(
        `trait-map-menu-${theme}.png`,
      );
      await page.getByRole("menuitem", { name: "Share as a link" }).click();
      // The address depends on the port
      await page.getByLabel("Your link").evaluate((input: HTMLInputElement) => {
        input.value = "https://example.com/neurodiversity/trait-map#map=1";
      });
      await expect(page.getByRole("dialog")).toHaveScreenshot(
        `trait-map-share-${theme}.png`,
      );
    });

    test("a shared map", async ({ page }) => {
      // Hyperfocus and Monotropism both 4 out of 4
      await page.goto(`${PATH}#map=1AAAAAAAAAAAAAAAAAAaAAAAAAAAAAAAM`);
      await expect(page.getByText(/shared as a link/)).toBeVisible();
      await page
        .getByRole("combobox", { name: "Find a trait" })
        .selectOption("Hyperfocus");
      await expect(page.getByText("Their answer:")).toBeVisible();
      await expect(page.locator("main")).toHaveScreenshot(
        `trait-map-shared-${theme}.png`,
      );
    });

    test("constellation in fullscreen", async ({ page }) => {
      await openConstellation(page);
      await page.getByRole("button", { name: "Fullscreen" }).click();
      const { x, y } =
        (await page
          .getByRole("application")
          .locator('[data-star="hyperfocus"]')
          .boundingBox()) ?? {};
      await page.mouse.move((x ?? 0) + 4, (y ?? 0) + 4);
      await expect(page.locator("main")).toHaveScreenshot(
        `trait-map-constellation-fullscreen-${theme}.png`,
      );
    });

    // Shows only scored traits, so new ones don't change it, apart from counts
    const openLines = async (page: Page) => {
      await saveAnswers(page);
      await page.goto(`${PATH}/my-map/lines`);
      await expect(page.getByRole("img", { name: /^3 out/ })).toBeVisible();
      await page.addStyleTag({
        content: `main div:has(> [role="status"] + button),
          main div:last-child > p:last-child { visibility: hidden; }`,
      });
      return page.locator("main > div").last();
    };

    test("lines", async ({ page }) => {
      await expect(await openLines(page)).toHaveScreenshot(
        `trait-map-lines-${theme}.png`,
      );
    });

    test.describe("phone", () => {
      test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

      test("filtered list", async ({ page }) => {
        await page.goto(`${PATH}/all?query=interests`);
        await expect(
          page.getByRole("link", { name: "Special Interests" }),
        ).toBeVisible();
        await expect(page.locator("main")).toHaveScreenshot(
          `trait-map-phone-list-${theme}.png`,
        );
      });

      test("my map", async ({ page }) => {
        await openMyMap(page);
        await expect(
          page.locator("section", {
            has: page.getByRole("heading", { name: "Sensory" }),
          }),
        ).toHaveScreenshot(`trait-map-phone-my-map-${theme}.png`);
      });

      test("lines", async ({ page }) => {
        await expect(await openLines(page)).toHaveScreenshot(
          `trait-map-phone-lines-${theme}.png`,
        );
      });

      test("first visit", async ({ page }) => {
        await openConstellation(page, false);
        await expect(page.locator("main")).toHaveScreenshot(
          `trait-map-phone-first-visit-${theme}.png`,
        );
      });

      test("help shrunk to a button", async ({ page }) => {
        await openConstellation(page, false);
        await page.getByRole("button", { name: "Shrink to a button" }).click();
        await expect(page.locator("main")).toHaveScreenshot(
          `trait-map-phone-help-shrunk-${theme}.png`,
        );
      });

      test("a trait in the constellation", async ({ page }) => {
        await openConstellation(page);
        await page
          .getByRole("combobox", { name: "Find a trait" })
          .selectOption("Hyperfocus");
        await expect(
          page.getByRole("heading", { name: "Hyperfocus" }),
        ).toBeVisible();
        await expect(page.locator("main")).toHaveScreenshot(
          `trait-map-phone-constellation-${theme}.png`,
        );
      });
    });
  });
}

// Starts from the dark theme, as paper always gets light colours
test.describe("trait map on paper", () => {
  // The width of A4 with 1cm margins
  test.use({ viewport: { width: 718, height: 1047 } });

  for (const view of ["constellation", "lines"]) {
    test(view, async ({ page }) => {
      await page.goto("/");
      await page.evaluate(() => localStorage.setItem("theme", "dark"));
      // Enough close together that some names need a number
      await saveAnswers(page, view === "constellation" ? CROWDED : []);
      await page.goto(view === "lines" ? `${PATH}/my-map/lines` : PATH);
      await page.emulateMedia({ media: "print" });
      await expect(page.getByText("Hyperfocus").first()).toBeVisible();
      // Its count changes with every new trait
      await page.addStyleTag({
        content: "main div:last-child > p:last-child { visibility: hidden; }",
      });
      await expect(page.locator("main")).toHaveScreenshot(
        `trait-map-paper-${view}.png`,
      );
    });
  }
});
