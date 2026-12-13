import { expect, type Page, test } from "@playwright/test";
import {
  mockOneOffActivity,
  mockPlannedInstance,
  mockStoredDayPlan,
  TODAY,
} from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";

async function openPlanner(page: Page) {
  // No particles, so the points land straight away
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedEnergyPlannerStorage(page, {
    activities: [mockOneOffActivity],
    dayPlans: {
      [TODAY]: mockStoredDayPlan([mockPlannedInstance(mockOneOffActivity.id)]),
    },
  });
  await page.goto("/energy-planner");
}

const pointsButton = (page: Page) =>
  page.getByRole("button", { name: /^\d+ points/ }).filter({ visible: true });

test("finishing an activity says how many points it earned and why", async ({
  page,
}) => {
  await openPlanner(page);
  await page.getByRole("button", { name: "Mark as done" }).click();

  // 3 for finishing, plus the activity's 45 energy
  await expect(
    page.getByText('+48 points for finishing "Morning Exercise"'),
  ).toBeVisible();
  await expect(pointsButton(page)).toHaveAccessibleName("48 points");
});

test("the points toggletip explains points and can switch the note off", async ({
  page,
}) => {
  await openPlanner(page);
  await pointsButton(page).click();
  await expect(page.getByText("Finish an activity")).toBeVisible();
  await expect(page.getByText("3 + its energy")).toBeVisible();

  await page
    .getByRole("checkbox", { name: "Show a note each time you earn points" })
    .uncheck();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Mark as done" }).click();
  await expect(pointsButton(page)).toHaveAccessibleName("48 points");
  await expect(page.getByText(/^\+48 points/)).not.toBeVisible();
});
