import { expect, test } from "../utils/accessibility-test";

const MOBILE_VIEWPORT = { width: 390, height: 844 };

// Stub the filing route so the test never files a real GitHub issue; the
// bodies it would have sent are returned for assertions.
async function stubFiling(page: import("@playwright/test").Page) {
  const sent: Record<string, string>[] = [];
  await page.route("**/api/suggestions", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({
      status: 201,
      json: {
        number: 99,
        url: "https://github.com/anniegarvey/portfolio/issues/99",
      },
    });
  });
  return sent;
}

test.describe("Suggestions", () => {
  test("desktop lightbulb button navigates to /suggestions", async ({
    page,
  }) => {
    await page.goto("/");

    // Lives in the desktop utility cluster beside the theme toggle, a
    // sibling of the <nav aria-label="Main navigation"> landmark.
    await page.getByRole("link", { name: "Suggest an improvement" }).click();

    await expect(page).toHaveURL("/suggestions");
    await expect(
      page.getByRole("heading", { name: "Suggest an Improvement" }),
    ).toBeVisible();
  });

  test("mobile top bar lightbulb button navigates to /suggestions", async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE_VIEWPORT);
    await page.goto("/");

    await page.getByRole("link", { name: "Suggest an improvement" }).click();

    await expect(page).toHaveURL("/suggestions");
  });

  test("submitting the form files the suggestion and stays on the page", async ({
    page,
  }) => {
    const sent = await stubFiling(page);
    await page.goto("/suggestions");

    const submit = page.getByRole("button", { name: "Send suggestion" });
    await expect(submit).toBeDisabled();

    await page.getByLabel("Title").fill("Add a dark mode toggle");
    await page
      .getByLabel("Description")
      .fill("It would be great to switch themes from the nav.");
    await expect(submit).toBeEnabled();
    await submit.click();

    await expect(page.getByRole("status")).toHaveText(
      "Thanks! It's issue #99.",
    );
    await expect(page).toHaveURL("/suggestions");
    await expect(page.getByText(/blocked/i)).toHaveCount(0);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      title: "Add a dark mode toggle",
      description: "It would be great to switch themes from the nav.",
    });
  });

  test("a suggestion opened from an app says which app it came from", async ({
    page,
  }) => {
    const sent = await stubFiling(page);
    await page.goto("/drift");

    await page.getByRole("link", { name: "Suggest an improvement" }).click();
    await expect(page).toHaveURL("/suggestions?from=%2Fdrift");

    await page.getByLabel("Title").fill("Slower swirls");
    await page.getByLabel("Description").fill("A calmer speed option.");
    await page.getByRole("button", { name: "Send suggestion" }).click();

    await expect(page.getByRole("status")).toContainText("#99");
    expect(sent[0].from).toBe("/drift");
  });

  test("meets accessibility standards", async ({ page, makeAxeBuilder }) => {
    await page.goto("/suggestions");
    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
