import {
  expect,
  test,
  violationFingerprints,
} from "../../utils/accessibility-test";
import { DEFAULT_CAPACITY, TODAY } from "../../utils/mocks";
import { goToEnergyPlannerWithSeed } from "../../utils/seed-storage";

const PAGES = [
  ["How a day works", "Go to today's plan", "/energy-planner"],
  ["Your energy types", "Change my energy types", "/energy-planner/settings"],
  [
    "Hard-to-start tasks",
    "Open hard-to-start settings",
    "/energy-planner/settings",
  ],
] as const;

test.describe("About Energy Planner", () => {
  test.beforeEach(async ({ page }) => {
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
    });
  });

  test("opens from the planner header", async ({ page }) => {
    await page.getByRole("link", { name: "About", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "About Energy Planner" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /^Privacy/ })).toHaveAttribute(
      "href",
      "/privacy",
    );
  });

  for (const [title, cta, href] of PAGES) {
    test(`${title} links back to About and on to the planner`, async ({
      page,
    }) => {
      await page.goto("/energy-planner/about");
      await page.getByRole("link", { name: new RegExp(`^${title}`) }).click();
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      await expect(page.getByRole("link", { name: cta })).toHaveAttribute(
        "href",
        href,
      );

      await page.getByRole("link", { name: "About", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "About Energy Planner" }),
      ).toBeVisible();
    });
  }

  test("points page lists what earns points and the games", async ({
    page,
  }) => {
    await page.goto("/energy-planner/about/points");
    await expect(
      page.getByRole("row", { name: /Finish an activity/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("link", { name: /^Drift/ }),
    ).toHaveAttribute("href", "/drift");
  });

  for (const path of [
    "/energy-planner/about",
    "/energy-planner/about/day",
    "/energy-planner/about/energy-types",
    "/energy-planner/about/hard-to-start",
    "/energy-planner/about/ideas-repeats-trends",
    "/energy-planner/about/points",
  ]) {
    test(`${path} has no automatically detectable accessibility issues`, async ({
      page,
      makeAxeBuilder,
    }) => {
      await page.goto(path);
      await page.getByRole("heading", { level: 1 }).waitFor();
      const results = await makeAxeBuilder().analyze();
      expect(violationFingerprints(results)).toMatchSnapshot();
    });
  }
});
