import { expect, test } from "@playwright/test";

test("links favicons that load, alongside the installed app's icon", async ({
  page,
}) => {
  await page.goto("/");

  for (const type of ["image/svg+xml", "image/x-icon"]) {
    const link = page.locator(`link[rel="icon"][type="${type}"]`);
    const href = await link.getAttribute("href");
    const response = await page.request.get(href ?? "");
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain(type);
  }

  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "href",
    "/icon-192.png",
  );
});
