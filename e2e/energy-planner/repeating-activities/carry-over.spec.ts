import type { Activity } from "@/lib/energy-planner/schema";
import { expect, test } from "../../utils/accessibility-test";
import {
  mockRepeatingActivity,
  mockStoredDayPlan,
  TODAY,
  YESTERDAY,
} from "../../utils/mocks";
import {
  goToEnergyPlannerWithSeed,
  reloadEnergyPlanner,
} from "../../utils/seed-storage";

const weekly = (carryOver: boolean): Activity => ({
  ...mockRepeatingActivity,
  title: "Water plants",
  repeatConfig: {
    frequency: 1,
    unit: "weeks",
    nextDueDate: YESTERDAY,
    carryOver,
  },
});

test.describe("Repeating Activities - Carry over if missed", () => {
  test("a missed repeat that carries over can be moved to today", async ({
    page,
  }) => {
    await goToEnergyPlannerWithSeed(page, {
      activities: [weekly(true)],
      dayPlans: { [TODAY]: mockStoredDayPlan([]) },
    });
    const uncompleted = page.getByTestId("uncompleted-activities");
    await expect(uncompleted.getByText("Water plants")).toBeVisible();

    await uncompleted
      .getByRole("button", { name: "Today", exact: true })
      .click();

    await expect(uncompleted).not.toBeVisible();
    await expect(
      page.getByTestId("selected-activities").getByText("Water plants"),
    ).toBeVisible();

    // Stays dealt with after a reload
    await reloadEnergyPlanner(page);
    await expect(
      page.getByTestId("selected-activities").getByText("Water plants"),
    ).toBeVisible();
    await expect(page.getByTestId("uncompleted-activities")).not.toBeVisible();
  });

  test("a missed repeat that doesn't carry over waits for its next due day", async ({
    page,
  }) => {
    await goToEnergyPlannerWithSeed(page, {
      activities: [weekly(false)],
      dayPlans: { [TODAY]: mockStoredDayPlan([]) },
    });
    await expect(page.getByTestId("selected-activities")).toBeVisible();
    await expect(page.getByTestId("uncompleted-activities")).not.toBeVisible();
  });
});
