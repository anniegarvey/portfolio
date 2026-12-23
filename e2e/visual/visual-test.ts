import {
  expect as baseExpect,
  test as baseTest,
  type Locator,
  type Page,
  type PageAssertionsToHaveScreenshotOptions,
} from "@playwright/test";
import { TODAY } from "../utils/mocks";

/**
 * `test` and `expect` for the specs in this folder (Biome stops them being
 * imported from "@playwright/test" here). They keep a snapshot from changing
 * unless the thing it shows has changed. See README.md in this folder.
 */

/** Every visual test starts at this time, on the pinned TODAY from mocks.ts. */
export const NOW = new Date(`${TODAY}T10:00:00`);

export const test = baseTest.extend({
  page: async ({ page }, use) => {
    await page.clock.setFixedTime(NOW);
    await use(page);
  },
});

/**
 * Marks the element for screenshot.css, which hides everything around it, and
 * moves it onto whole pixels. Page layout often leaves an element at, say,
 * y = 310.4, so any change above it re-rounds its height and redraws its text.
 */
async function isolate(target: Locator): Promise<void> {
  await target.evaluate(async (element: HTMLElement) => {
    element.dataset.originalStyle = element.getAttribute("style") ?? "";
    await document.fonts.ready;
    // An element still sliding into place has no settled position to round
    await Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime))
        .map((a) => a.finished),
    );
    element.dataset.snapshotTarget = "";
    const { x, y, width } = element.getBoundingClientRect();
    const { position, top, left } = getComputedStyle(element);
    // Moved in the layout: a transform would leave borders and icons blurred
    // by the same fraction it was meant to remove
    if (position === "fixed") {
      // Modal centres itself with a transform, which has that same problem
      Object.assign(element.style, {
        animation: "none",
        inset: `${Math.round(y)}px auto auto ${Math.round(x)}px`,
        margin: "0",
        transform: "none",
        width: `${width}px`,
      });
    } else if (position === "static" || position === "relative") {
      const nudge = (current: string, offset: number) =>
        `${(Number.parseFloat(current) || 0) + Math.round(offset) - offset}px`;
      Object.assign(element.style, {
        left: nudge(left, x),
        position: "relative",
        top: nudge(top, y),
      });
    }
  });
}

async function release(target: Locator): Promise<void> {
  await target.evaluate((element: HTMLElement) => {
    delete element.dataset.snapshotTarget;
    element.setAttribute("style", element.dataset.originalStyle ?? "");
    delete element.dataset.originalStyle;
  });
}

export const expect = baseExpect.extend({
  async toHaveScreenshot(
    target: Page | Locator,
    name: string,
    options?: PageAssertionsToHaveScreenshotOptions,
  ) {
    if ("goto" in target) {
      await baseExpect(target).toHaveScreenshot(name, options);
    } else {
      await isolate(target);
      await baseExpect(target).toHaveScreenshot(name, options);
      await release(target);
    }
    return { message: () => "", pass: true };
  },
}) as typeof baseExpect;
