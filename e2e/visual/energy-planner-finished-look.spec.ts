import type { Page } from "@playwright/test";
import type { Activity } from "@/lib/energy-planner/schema";
import { mockPlannedInstance, mockStoredDayPlan, TODAY } from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

const activity = (
  n: number,
  title: string,
  energyCost: Activity["energyCost"],
  extra?: Partial<Activity>,
): Activity => ({
  id: `ffffffff-0000-0000-0000-00000000000${n}`,
  title,
  energyCost,
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  defaultZoneId: "morning",
  ...extra,
});

// One of each flower, and paint of one, two and three colours
const FINISHED = [
  activity(1, "Water the plants", { physical: 5, social: 0, executive: 0 }),
  activity(2, "Coffee with Sam", { physical: 5, social: 15, executive: 0 }),
  activity(
    3,
    "Call the dentist about moving the appointment",
    { physical: 5, social: 10, executive: 15 },
    { description: "Ask for a morning, and whether they can text the time" },
  ),
];
const TO_DO = activity(4, "Tidy the desk", {
  physical: 10,
  social: 0,
  executive: 5,
});

async function openPlanner(
  page: Page,
  theme: "light" | "dark",
  look: "flower" | "paint",
) {
  await seedEnergyPlannerStorage(page, {
    activities: [...FINISHED, TO_DO],
    dayPlans: {
      [TODAY]: mockStoredDayPlan([
        ...FINISHED.map(({ id }) =>
          mockPlannedInstance(id, { zoneId: "morning", completed: true }),
        ),
        mockPlannedInstance(TO_DO.id, { zoneId: "morning" }),
      ]),
    },
  });
  await page.evaluate(
    ([t, l]) => {
      localStorage.setItem("theme", t);
      localStorage.setItem("energy-planner-finished-look", l);
    },
    [theme, look],
  );
  await page.goto("/energy-planner");
  await page.locator("[data-finished-look]").first().waitFor();
  await page.waitForLoadState("networkidle");
}

for (const look of ["flower", "paint"] as const) {
  for (const theme of ["light", "dark"] as const) {
    test(`finished activities with ${look}, ${theme}`, async ({ page }) => {
      await openPlanner(page, theme, look);
      await expect(
        page.getByTestId("zone-activities-morning"),
      ).toHaveScreenshot(`finished-${look}-${theme}.png`);
    });
  }

  test(`finished activities with ${look} on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await openPlanner(page, "light", look);
    await expect(page.getByTestId("zone-activities-morning")).toHaveScreenshot(
      `finished-${look}-phone.png`,
    );
  });
}
