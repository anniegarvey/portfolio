import type { Activity } from "@/lib/energy-planner/schema";
import { expect, test } from "../../utils/accessibility-test";
import {
  mockRepeatingActivity,
  mockStoredDayPlan,
  TODAY,
} from "../../utils/mocks";
import { seedEnergyPlannerStorage } from "../../utils/seed-storage";

const weekly: Activity = {
  ...mockRepeatingActivity,
  title: "Water plants",
  repeatConfig: { frequency: 1, unit: "weeks", nextDueDate: TODAY },
};

test.describe("Repeating Activities - Shifting later repeats", () => {
  test("moving with 'Tomorrow onwards' restarts the weekly schedule from tomorrow", async ({
    page,
  }) => {
    await seedEnergyPlannerStorage(page, {
      activities: [weekly],
      dayPlans: { [TODAY]: mockStoredDayPlan([]) },
    });
    await page.goto("/energy-planner");
    const plan = page.getByTestId("selected-activities");
    await expect(plan.getByText("Water plants")).toBeVisible();

    await page.getByRole("button", { name: "Move activity" }).click();
    await page
      .getByRole("menuitem", { name: "Tomorrow onwards", exact: true })
      .click();
    await expect(plan.getByText("Water plants")).not.toBeVisible();

    const nextDay = page.getByRole("button", { name: "Next day" });
    await nextDay.click();
    await expect(plan.getByText("Water plants")).toHaveCount(1);

    // A week after today is no longer due; a week after tomorrow is
    for (let day = 2; day <= 7; day++) await nextDay.click();
    await expect(plan.getByText("Water plants")).not.toBeVisible();
    await nextDay.click();
    await expect(plan.getByText("Water plants")).toBeVisible();
  });
});
