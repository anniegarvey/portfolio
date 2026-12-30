import { expect, type Page, test } from "@playwright/test";
import {
  mockOneOffActivity,
  mockPlannedInstance,
  mockStoredDayPlan,
  TODAY,
} from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";

async function openPlanner(page: Page) {
  await seedEnergyPlannerStorage(page, {
    activities: [mockOneOffActivity],
    dayPlans: {
      [TODAY]: mockStoredDayPlan([mockPlannedInstance(mockOneOffActivity.id)]),
    },
  });
  await page.goto("/energy-planner");
}

const card = (page: Page) =>
  page.getByRole("article").filter({ hasText: mockOneOffActivity.title });

/** Names of the animations set on the finished look and everything in it. */
const animations = (page: Page) =>
  card(page)
    .locator("[data-finished-look]")
    .evaluate((el) =>
      [...el.querySelectorAll("*")]
        .map((node) => getComputedStyle(node).animationName)
        .filter((name) => name !== "none"),
    );

async function chooseLook(page: Page, label: string, stored: string) {
  await page.goto("/energy-planner/settings");
  // A choice made before React is listening is lost, so try again
  await expect(async () => {
    await page.getByLabel("When you finish an activity").selectOption(label);
    expect(
      await page.evaluate(() =>
        localStorage.getItem("energy-planner-finished-look"),
      ),
    ).toBe(stored);
  }).toPass();
  await page.goto("/energy-planner");
}

test("a flower grows when you finish an activity, and is simply there after a reload", async ({
  page,
}) => {
  await openPlanner(page);
  const before = await card(page).boundingBox();
  await page.getByRole("button", { name: "Mark as done" }).click();

  await expect(
    card(page).locator('[data-finished-look="flower"]'),
  ).toBeVisible();
  expect((await animations(page)).length).toBeGreaterThan(0);
  // Nothing below it moves
  expect((await card(page).boundingBox())?.height).toBe(before?.height);

  await page.reload();
  await expect(
    card(page).locator('[data-finished-look="flower"]'),
  ).toBeVisible();
  expect(await animations(page)).toEqual([]);
});

test("the setting changes the flower to paint, or to neither", async ({
  page,
}) => {
  await openPlanner(page);
  await page.getByRole("button", { name: "Mark as done" }).click();
  await expect(
    card(page).locator('[data-finished-look="flower"]'),
  ).toBeVisible();

  await chooseLook(page, "The colour soaks in", "paint");
  await expect(
    card(page).locator('[data-finished-look="paint"]'),
  ).toBeAttached();

  await chooseLook(page, "Just cross it out", "plain");
  await expect(
    page.getByRole("button", { name: "Mark as not done" }),
  ).toBeVisible();
  await expect(page.locator("[data-finished-look]")).toHaveCount(0);
});

for (const look of ["flower", "paint"]) {
  test(`${look} stays still with reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openPlanner(page);
    await page.evaluate(
      (l) => localStorage.setItem("energy-planner-finished-look", l),
      look,
    );
    await page.reload();
    await page.getByRole("button", { name: "Mark as done" }).click();
    await expect(page.locator("[data-finished-look]")).toBeAttached();
    expect(await animations(page)).toEqual([]);
  });
}
