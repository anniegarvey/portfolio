import { expect, test } from "../../utils/accessibility-test";
import {
  DEFAULT_CAPACITY,
  mockOneOffActivity,
  mockPlannedInstance,
  mockStoredDayPlan,
  TODAY,
} from "../../utils/mocks";
import { goToEnergyPlannerWithSeed } from "../../utils/seed-storage";

test.describe("Navigation - Days", () => {
  test.beforeEach(async ({ page }) => {
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
    });
  });

  test("should allow navigating between days", async ({
    page,
    makeAxeBuilder,
  }) => {
    // Verify "Today" indicator is visible
    await expect(page.getByText("Today", { exact: true })).toBeVisible();

    // Navigate to previous day
    await page.getByRole("button", { name: "Previous day" }).click();

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);

    // "Today" should no longer be visible, "Go to Today" button should appear
    await expect(page.getByText("Today", { exact: true })).not.toBeVisible();
    await expect(
      page.getByRole("button", { name: "Go to Today" }),
    ).toBeVisible();

    // Navigate back to today
    await page.getByRole("button", { name: "Go to Today" }).click();
    await expect(page.getByText("Today", { exact: true })).toBeVisible();

    // Navigate to next day
    await page.getByRole("button", { name: "Next day" }).click();
    await expect(page.getByText("Today", { exact: true })).not.toBeVisible();
  });

  test("moves to the new day when the planner was left open overnight", async ({
    page,
  }) => {
    await goToEnergyPlannerWithSeed(page, {
      activities: [mockOneOffActivity],
      dayPlans: {
        [TODAY]: mockStoredDayPlan([
          mockPlannedInstance(mockOneOffActivity.id),
        ]),
      },
    });
    // An energy check left open belongs to the old day
    await page.getByRole("button", { name: "Change", exact: true }).click();
    const startingPace = page.getByRole("dialog", { name: "Starting pace" });
    const physical = startingPace.getByRole("slider", { name: /Physical/ });
    await physical.fill("70");

    const tomorrow = new Date(`${TODAY}T08:00:00`);
    tomorrow.setDate(tomorrow.getDate() + 1);
    await page.clock.setFixedTime(tomorrow);
    // What the browser sends when a tab or the installed app is reopened.
    await page.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );

    // The new day starts with its own energy check
    await expect(physical).toHaveValue("0");
    await page.keyboard.press("Escape");

    await expect(
      page.getByText(
        tomorrow.toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Go to Today" }),
    ).not.toBeVisible();
    // Yesterday's plan stayed on yesterday, so what's unfinished is offered
    await expect(page.getByText("Your Day Plan (0)")).toBeVisible();
    await expect(page.getByTitle("Move to today")).toBeVisible();
  });
});
