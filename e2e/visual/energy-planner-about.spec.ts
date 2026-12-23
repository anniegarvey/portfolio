import type { Page } from "@playwright/test";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

const PAGES = [
  ["about", "/energy-planner/about"],
  ["day", "/energy-planner/about/day"],
  ["energy-types", "/energy-planner/about/energy-types"],
  ["hard-to-start", "/energy-planner/about/hard-to-start"],
  ["ideas-repeats-trends", "/energy-planner/about/ideas-repeats-trends"],
  ["points", "/energy-planner/about/points"],
] as const;

async function open(page: Page, path: string, theme: "light" | "dark") {
  await page.goto("/");
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto(path);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.waitForLoadState("networkidle");
}

for (const [name, path] of PAGES) {
  for (const theme of ["light", "dark"] as const) {
    test(`${name}, ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1100 });
      await open(page, path, theme);
      await expect(page.getByRole("main")).toHaveScreenshot(
        `${name}-${theme}.png`,
      );
    });
  }
}

test("about on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 1400 });
  await open(page, "/energy-planner/about", "light");
  await expect(page.getByRole("main")).toHaveScreenshot("about-phone.png");
});
