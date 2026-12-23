import type { Page } from "@playwright/test";
import type { CapacityReading } from "@/lib/energy-planner/schema";
import {
  DEFAULT_CAPACITY,
  mockOneOffActivity,
  mockPlannedInstance,
  TODAY,
} from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

const reading = (
  id: string,
  date: string,
  time: string,
  capacity: Record<string, number>,
  changedBy?: string[],
): CapacityReading => ({
  id,
  at: new Date(`${date}T${time}:00`).toISOString(),
  capacity,
  ...(changedBy ? { changedBy } : {}),
});

const START = { physical: 25, social: 15, executive: 20 };

async function open(
  page: Page,
  theme: "light" | "dark",
  readings: CapacityReading[] = [],
) {
  // Tall enough that the whole prompt shows without scrolling
  await page.setViewportSize({ width: 1280, height: 1400 });
  // A fixed time of day, so the recheck is due and the times read the same
  await page.clock.setFixedTime(new Date(`${TODAY}T10:30:00`));
  await seedEnergyPlannerStorage(page, {
    dayPlans: readings.length
      ? { [TODAY]: { dailyCapacity: START, capacityReadings: readings } }
      : {},
  });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner");
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  test(`starting pace prompt, ${theme}`, async ({ page }) => {
    await open(page, theme);
    const modal = page.getByRole("dialog", { name: "Starting pace" });
    await modal.getByRole("slider", { name: "Physical" }).fill("25");
    await modal.getByRole("slider", { name: "Social" }).fill("15");
    await modal.getByRole("slider", { name: "Executive" }).fill("20");
    await modal.getByText("Not sure? Notice signals").nth(2).click();
    await expect(modal).toHaveScreenshot(`capacity-start-${theme}.png`);
  });

  test(`recheck on the day plan, ${theme}`, async ({ page }) => {
    await open(page, theme, [reading("r1", TODAY, "08:05", START)]);
    const card = page.getByRole("note", { name: "Energy recheck" });
    await expect(card).toHaveScreenshot(`capacity-recheck-card-${theme}.png`);

    await card.getByRole("button", { name: "Recheck" }).click();
    const modal = page.getByRole("dialog", { name: "Recheck your energy" });
    await modal.getByRole("slider", { name: "Physical" }).fill("55");
    await modal.getByRole("slider", { name: "Executive" }).fill("40");
    await modal.getByText("Coffee or food").click();
    await modal.getByText("Moved around").click();
    await modal.getByText("Hearing a critic?").click();
    await expect(modal).toHaveScreenshot(`capacity-recheck-modal-${theme}.png`);
  });

  test(`recheck waits half an hour after the starting pace, ${theme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 1400 });
    await page.clock.setFixedTime(new Date(`${TODAY}T10:30:00`));
    await seedEnergyPlannerStorage(page, {
      activities: [mockOneOffActivity],
      dayPlans: {
        [TODAY]: {
          dailyCapacity: START,
          capacityReadings: [reading("r1", TODAY, "10:20", START)],
          plannedInstances: [
            mockPlannedInstance(mockOneOffActivity.id, { completed: true }),
          ],
        },
      },
    });
    await page.evaluate((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/energy-planner");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "More" }).click();
    const note = page.getByText(/was a provisional starting pace/);
    await expect(note).toContainText("A recheck comes at 10:50.");
    await expect(note).toHaveScreenshot(
      `capacity-recheck-waiting-${theme}.png`,
    );
  });

  test(`readings history, ${theme}`, async ({ page }) => {
    // Pinned, as the history covers the 30 days up to today
    await page.clock.setFixedTime(new Date("2026-12-02T18:00:00"));
    await seedEnergyPlannerStorage(page, {
      dayPlans: {
        "2026-11-30": {
          dailyCapacity: DEFAULT_CAPACITY,
          capacityReadings: [
            reading("a", "2026-11-30", "08:40", START),
            reading("b", "2026-11-30", "10:15", { ...START, physical: 50 }, [
              "Coffee or food",
              "Moved around",
            ]),
          ],
        },
        "2026-12-01": {
          dailyCapacity: DEFAULT_CAPACITY,
          capacityReadings: [
            reading("c", "2026-12-01", "09:10", {
              physical: 30,
              social: 30,
              executive: 35,
            }),
            reading(
              "d",
              "2026-12-01",
              "11:00",
              {
                physical: 30,
                social: 10,
                executive: 35,
              },
              ["Something draining"],
            ),
          ],
        },
        "2026-12-02": {
          dailyCapacity: DEFAULT_CAPACITY,
          capacityReadings: [reading("e", "2026-12-02", "08:20", START)],
        },
      },
    });
    await page.evaluate((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/energy-planner/wellness");
    const history = page.getByRole("region", { name: "Energy readings" });
    await history.waitFor();
    await page.waitForLoadState("networkidle");
    await expect(history).toHaveScreenshot(`capacity-history-${theme}.png`);
  });
}
