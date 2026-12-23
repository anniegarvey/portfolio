import { expect, type Page, test } from "@playwright/test";
import type { Activity } from "@/lib/energy-planner/schema";
import { mockPlannedInstance, mockStoredDayPlan, TODAY } from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { getDevToolsMask } from "./reveal-all";

test.describe.configure({ mode: "serial" });

// The seven days before today, so the activity reaches the default threshold
const putOffDates = Array.from({ length: 7 }, (_, i) => {
  const d = new Date(`${TODAY}T12:00:00`);
  d.setDate(d.getDate() - (i + 1));
  return d.toISOString().split("T")[0];
});

const activity = (n: number, title: string, extra: Partial<Activity>) =>
  ({
    id: `eeeeeeee-0000-0000-0000-00000000000${n}`,
    title,
    energyCost: { physical: 5, social: 0, executive: 15 },
    factors: {
      initiationDifficulty: 2,
      terminationDifficulty: 2,
      isRestorative: false,
    },
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
    defaultZoneId: "morning",
    ...extra,
  }) as Activity;

const ACTIVITIES = [
  activity(1, "Book the boiler service", { putOffDates }),
  activity(2, "Sort the recycling", { putOffDates: putOffDates.slice(0, 2) }),
];

async function openPlanner(
  page: Page,
  theme: "light" | "dark",
  activities = ACTIVITIES,
) {
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00`));
  await seedEnergyPlannerStorage(page, {
    activities,
    dayPlans: {
      [TODAY]: mockStoredDayPlan(
        activities.map((a) =>
          mockPlannedInstance(a.id, { zoneId: a.defaultZoneId }),
        ),
      ),
    },
  });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner");
  await page.getByText("Book the boiler service").waitFor();
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  test(`hint on an activity put off often, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    await expect(
      page.getByRole("button", {
        name: "Hard to start? Add a step or helper",
      }),
    ).toHaveCount(1);
    await expect(page.getByTestId("selected-activities")).toHaveScreenshot(
      `hard-to-start-day-plan-${theme}.png`,
    );
  });

  test(`hard-to-start settings, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    await page.getByRole("button", { name: "Manage Activities" }).click();
    const dialog = page.getByRole("dialog", { name: "Available Activities" });
    await dialog.getByText("Hard-to-start nudges").click();
    const details = dialog.locator("details");
    await details.scrollIntoViewIfNeeded();
    await expect(details).toHaveScreenshot(
      `hard-to-start-settings-${theme}.png`,
    );
  });
}

test("hints fit on one line on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPlanner(page, "light", [
    ACTIVITIES[0],
    activity(3, "Reply to the letter", {
      putOffDates,
      firstStep: "Find a pen",
    }),
  ]);
  await expect(page.getByTestId("selected-activities")).toHaveScreenshot(
    "hard-to-start-day-plan-phone.png",
    { mask: getDevToolsMask(page) },
  );
});
