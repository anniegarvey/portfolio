import type { Page } from "@playwright/test";
import type { Activity } from "@/lib/energy-planner/schema";
import { DEFAULT_CAPACITY, TODAY } from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

const DAY = 24 * 60 * 60 * 1000;

const idea = (
  n: number,
  title: string,
  daysAgo: number,
  energyCost: Activity["energyCost"],
  helpers?: string[],
): Activity => ({
  id: `bbbbbbbb-0000-0000-0000-00000000000${n}`,
  title,
  energyCost,
  // Midday, so the age reads the same whenever the test runs
  createdAt: new Date(new Date(`${TODAY}T12:00:00`).getTime() - daysAgo * DAY),
  helpers,
});

const IDEAS = [
  idea(1, "Ask Jo about the allotment", 0, {}),
  idea(2, "Repot the monstera", 2, { physical: 15, executive: 5 }),
  idea(3, "Research a new sketchbook", 16, { executive: 10 }, ["Audiobook"]),
  idea(4, "Sort the photo backup", 36, { executive: 25 }),
];

// Enough for a second page at the default 5 a page
const MORE_IDEAS = [
  ...IDEAS,
  idea(5, "Return the library books", 40, { physical: 10 }),
  idea(6, "Fix the bike light", 45, { executive: 5 }),
  idea(7, "Write to Gran", 50, { social: 10 }),
];

async function openPlanner(
  page: Page,
  theme: "light" | "dark",
  activities = IDEAS,
) {
  await seedEnergyPlannerStorage(page, {
    activities,
    dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
  });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner");
  await page.getByText("Sort the photo backup").waitFor();
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  test(`jot box, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    const box = page.getByRole("textbox", { name: "Jot down an idea" });
    await box.fill("Book the boiler service");
    await box.press("Enter");
    await expect(page.locator("form").filter({ has: box })).toHaveScreenshot(
      `jot-box-${theme}.png`,
    );
  });

  test(`ideas shelf, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    await expect(page.getByTestId("ideas-shelf")).toHaveScreenshot(
      `ideas-shelf-${theme}.png`,
    );
  });

  test(`ideas shelf with pages, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme, MORE_IDEAS);
    const shelf = page.getByTestId("ideas-shelf");
    await expect(
      shelf.getByRole("navigation", { name: "Pages of ideas" }),
    ).toHaveScreenshot(`ideas-shelf-pager-${theme}.png`);
  });

  test(`ideas shelf minimised, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    const shelf = page.getByTestId("ideas-shelf");
    await shelf.getByRole("button", { name: "Minimise ideas" }).click();
    await expect(shelf).toHaveScreenshot(`ideas-shelf-minimised-${theme}.png`);
  });

  test(`delete idea dialog, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    await page
      .getByRole("article")
      .filter({ hasText: "Repot the monstera" })
      .getByRole("button", { name: "Delete activity" })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Delete idea?" }),
    ).toHaveScreenshot(`delete-idea-${theme}.png`);
  });
}
