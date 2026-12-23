import { expect, type Page, test } from "@playwright/test";
import type { Activity } from "@/lib/energy-planner/schema";
import { mockRepeatingActivity, mockStoredDayPlan } from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { pinDay, TODAY, YESTERDAY } from "./pinned-day";

test.describe.configure({ mode: "serial" });

const weekly: Activity = {
  ...mockRepeatingActivity,
  title: "Water plants",
  repeatConfig: {
    frequency: 1,
    unit: "weeks",
    nextDueDate: YESTERDAY,
    carryOver: true,
  },
};

async function openPlanner(page: Page, theme: "light" | "dark") {
  await pinDay(page);
  await seedEnergyPlannerStorage(page, {
    activities: [weekly],
    dayPlans: { [TODAY]: mockStoredDayPlan([]) },
  });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner");
  await page.getByTestId("uncompleted-activities").waitFor();
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  test(`carried-over repeat in uncompleted activities, ${theme}`, async ({
    page,
  }) => {
    await openPlanner(page, theme);
    // The due date moves every day, so it is masked
    const section = page.getByTestId("uncompleted-activities");
    await expect(section).toHaveScreenshot(`carry-over-card-${theme}.png`, {
      mask: [section.getByText(/^from /)],
    });
  });

  test(`carry over toggle in the activity form, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    await page.getByRole("button", { name: "Manage Activities" }).click();
    await page.getByRole("button", { name: "New Activity" }).click();
    const form = page.getByRole("dialog", { name: "Create New Activity" });
    await form.getByLabel("Repeat this activity").check();
    await form.getByLabel("Carry over if missed").check();
    const toggle = form.getByLabel("Carry over if missed");
    const row = toggle.locator("xpath=../..");
    // Centred, so the form's sticky submit button doesn't cover it
    await row.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect(row).toHaveScreenshot(`carry-over-toggle-${theme}.png`, {
      mask: [form.getByLabel("Next Due Date")],
    });
  });
}
