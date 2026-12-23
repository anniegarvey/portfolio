import type { Page } from "@playwright/test";
import type { Activity } from "@/lib/energy-planner/schema";
import {
  mockPlannedInstance,
  mockStoredDayPlan,
  TODAY,
  YESTERDAY,
} from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

const activity = (n: number, title: string, physical: number) =>
  ({
    id: `ffffffff-0000-0000-0000-00000000000${n}`,
    title,
    energyCost: { physical, social: 0, executive: 5 },
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
    defaultZoneId: "morning",
  }) as Activity;

const MOVE_FURNITURE = activity(1, "Move the furniture", 80);
const POST_PARCEL = activity(2, "Post the parcel", 10);

async function openPlanner(page: Page, theme: "light" | "dark") {
  await seedEnergyPlannerStorage(page, {
    activities: [MOVE_FURNITURE, POST_PARCEL],
    dayPlans: {
      [TODAY]: mockStoredDayPlan([
        mockPlannedInstance(MOVE_FURNITURE.id, { zoneId: "morning" }),
      ]),
      [YESTERDAY]: mockStoredDayPlan([
        mockPlannedInstance(POST_PARCEL.id, { zoneId: "morning" }),
      ]),
    },
  });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner");
  await page.getByText("Move the furniture").first().waitFor();
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  test(`over-capacity advice and earlier days, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    await expect(
      page.getByText(/Over today's Physical energy/),
    ).toHaveScreenshot(`over-capacity-${theme}.png`);
    await expect(page.getByTestId("uncompleted-activities")).toHaveScreenshot(
      `still-waiting-${theme}.png`,
    );
  });

  test(`games to spend points on, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    const games = page.getByText("Earn points here").locator("..");
    await games.scrollIntoViewIfNeeded();
    await expect(games).toHaveScreenshot(`games-${theme}.png`);
  });
}
