import { expect, type Page, test } from "@playwright/test";
import { getDevToolsMask } from "./reveal-all";

test.describe.configure({ mode: "serial" });

async function openForm(page: Page, theme: "light" | "dark") {
  await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/suggestions");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Title").fill("Slower swirls");
  await page.getByLabel("Description").fill("A calmer speed option.");
}

for (const theme of ["light", "dark"] as const) {
  test(`suggestion sent, ${theme}`, async ({ page }) => {
    await page.route("**/api/suggestions", (route) =>
      route.fulfill({
        status: 201,
        json: {
          number: 99,
          url: "https://github.com/anniegarvey/portfolio/issues/99",
        },
      }),
    );
    await openForm(page, theme);
    await page.getByRole("button", { name: "Send suggestion" }).click();
    await page.getByRole("status").getByText("#99").waitFor();
    await expect(page).toHaveScreenshot(`suggestion-sent-${theme}.png`, {
      mask: getDevToolsMask(page),
    });
  });

  test(`suggestion refused, ${theme}`, async ({ page }) => {
    await page.route("**/api/suggestions", (route) =>
      route.fulfill({
        status: 429,
        json: { error: "Too many suggestions. Please try again later." },
      }),
    );
    await openForm(page, theme);
    await page.getByRole("button", { name: "Send suggestion" }).click();
    await page.getByText("Too many suggestions").waitFor();
    await expect(page).toHaveScreenshot(`suggestion-refused-${theme}.png`, {
      mask: getDevToolsMask(page),
    });
  });
}
