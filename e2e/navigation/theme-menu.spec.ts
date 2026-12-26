import type { Page } from "@playwright/test";
import { expect, test } from "../utils/accessibility-test";

const dataTheme = (page: Page) =>
  page.evaluate(() => document.documentElement.getAttribute("data-theme"));

const variable = (page: Page, name: string) =>
  page.evaluate(
    (n) => getComputedStyle(document.documentElement).getPropertyValue(n),
    name,
  );

const openPanel = async (page: Page) => {
  await page.getByRole("button", { name: "Theme and colours" }).click();
  return page.getByRole("dialog", { name: "Theme and colours" });
};

test.describe("Theme menu", () => {
  test("switches between system, light and dark", async ({ page }) => {
    await page.goto("/");
    expect(await dataTheme(page)).toBeNull();

    const panel = await openPanel(page);
    await panel.getByRole("radio", { name: "Dark" }).check();
    expect(await dataTheme(page)).toBe("dark");

    await panel.getByRole("radio", { name: "System" }).check();
    expect(await dataTheme(page)).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBeNull();
  });

  test("keeps the theme and colours after a reload, from the first paint", async ({
    page,
  }) => {
    await page.goto("/energy-planner/settings");
    const violet = await variable(page, "--color-primary-600");

    const panel = await openPanel(page);
    await panel.getByRole("radio", { name: "Dark" }).check();
    await panel.getByRole("radio", { name: "Cocoa" }).check();
    const cocoa = await variable(page, "--color-primary-600");
    expect(cocoa).not.toBe(violet);

    // Before React runs, so nothing flashes violet
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        const root = document.documentElement;
        Object.assign(window, {
          firstPaint: [
            root.getAttribute("data-theme"),
            getComputedStyle(root).getPropertyValue("--color-primary-600"),
          ],
        });
      });
    });
    await page.reload();
    expect(
      await page.evaluate(
        () => (window as unknown as { firstPaint: string[] }).firstPaint,
      ),
    ).toEqual(["dark", cocoa]);

    const reopened = await openPanel(page);
    await expect(reopened.getByRole("radio", { name: "Cocoa" })).toBeChecked();
    await reopened.getByRole("radio", { name: "Violet" }).check();
    expect(await variable(page, "--color-primary-600")).toBe(violet);
  });

  test("works in the phone menu", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");
    await page.getByRole("button", { name: "Toggle navigation menu" }).click();

    const panel = await openPanel(page);
    await panel.getByRole("radio", { name: "Light" }).check();
    expect(await dataTheme(page)).toBe("light");
    await panel.getByLabel("Background tint").scrollIntoViewIfNeeded();
    await expect(panel.getByLabel("Background tint")).toBeInViewport();

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(
      page.getByRole("dialog", { name: "Navigation menu" }),
    ).toBeVisible();
  });

  for (const theme of ["Light", "Dark"]) {
    for (const preset of ["Violet", "Cocoa", "Clear"]) {
      test(`${preset} meets accessibility standards in ${theme}`, async ({
        page,
        makeAxeBuilder,
      }) => {
        await page.goto("/energy-planner/settings");
        const panel = await openPanel(page);
        await panel.getByRole("radio", { name: theme }).check();
        await panel.getByRole("radio", { name: preset }).check();
        await page.waitForTimeout(1000); // Wait for loading animations to complete
        const results = await makeAxeBuilder().analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }
});
