import { expect, test } from "./visual-test";

// Every form field shares these styles, so one form stands for the rest
for (const theme of ["light", "dark"] as const) {
  test(`form field in focus, ${theme}`, async ({ page }) => {
    await page.goto("/");
    await page.evaluate((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/suggestions");
    const title = page.getByLabel("Title");
    await title.fill("Bigger text");
    await expect(title).toBeFocused();
    await expect(page.locator("form")).toHaveScreenshot(
      `form-field-focus-${theme}.png`,
    );
  });
}
