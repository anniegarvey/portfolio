import type { Page } from "@playwright/test";
import type { Activity } from "@/lib/energy-planner/schema";
import { mockPlannedInstance, mockStoredDayPlan } from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

// Fixed dates, so the uncompleted card's "from <date>" label never changes
const TODAY = "2026-12-06";
const YESTERDAY = "2026-12-05";

const activity = (
  n: number,
  title: string,
  extra?: Partial<Activity>,
): Activity => ({
  id: `eeeeeeee-0000-0000-0000-00000000000${n}`,
  title,
  energyCost: { physical: 10, social: 0, executive: 15 },
  factors: {
    initiationDifficulty: 3,
    terminationDifficulty: 2,
    isRestorative: false,
  },
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  defaultZoneId: "morning",
  ...extra,
});

// A one-off, a repeating activity that is due (projected) and a completed one
const ONE_OFF = activity(1, "Call the dentist");
const REPEATING = activity(2, "Water the plants", {
  repeatConfig: {
    frequency: 1,
    unit: "days",
    nextDueDate: TODAY,
    defaultZoneId: "morning",
  },
});
const DONE = activity(3, "Tidy the kitchen");

async function openPlanner(page: Page, theme: "light" | "dark") {
  await page.clock.setFixedTime(new Date(`${TODAY}T12:00:00`));
  await seedEnergyPlannerStorage(page, {
    activities: [ONE_OFF, REPEATING, DONE],
    dayPlans: {
      // Left undone yesterday, so it shows as an uncompleted activity
      [YESTERDAY]: mockStoredDayPlan([
        mockPlannedInstance(ONE_OFF.id, { id: "leftover", zoneId: "morning" }),
      ]),
      [TODAY]: mockStoredDayPlan([
        mockPlannedInstance(ONE_OFF.id, { zoneId: "morning" }),
        mockPlannedInstance(DONE.id, { zoneId: "morning", completed: true }),
      ]),
    },
  });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner");
  await page.getByText("Water the plants").waitFor();
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  test(`one-off, repeating and completed activities, ${theme}`, async ({
    page,
  }) => {
    await openPlanner(page, theme);
    await expect(page.getByTestId("selected-activities")).toHaveScreenshot(
      `activity-styles-${theme}.png`,
    );
  });

  test(`focused undo button shows only an outline, ${theme}`, async ({
    page,
  }) => {
    await openPlanner(page, theme);
    const undo = page.getByRole("button", { name: "Mark as not done" });
    await undo.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(undo).toBeFocused();
    await expect(
      page.getByRole("article").filter({ has: undo }),
    ).toHaveScreenshot(`activity-undo-focus-${theme}.png`);
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`energy type editor with icon and signals, ${theme}`, async ({
    page,
  }) => {
    await openPlanner(page, theme);
    await page.getByRole("button", { name: "Edit Capacity" }).click();
    await page.getByRole("button", { name: "Manage Energy Types" }).click();
    await page.getByRole("button", { name: "Edit Social" }).click();
    const dialog = page.getByRole("dialog", { name: "Edit Energy Type" });
    await dialog.getByRole("radio", { name: "People" }).waitFor();
    await expect(dialog).toHaveScreenshot(`energy-type-editor-${theme}.png`);
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`uncompleted activity from a previous day, ${theme}`, async ({
    page,
  }) => {
    await openPlanner(page, theme);
    const section = page.getByTestId("uncompleted-activities");
    await section.getByTitle("10 Physical").waitFor();
    await expect(section).toHaveScreenshot(`uncompleted-${theme}.png`);
  });
}
