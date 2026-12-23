import type { Page } from "@playwright/test";
import type { Activity, CapacityReading } from "@/lib/energy-planner/schema";
import type { StoredDayPlan } from "@/lib/energy-planner/storage";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

// A fixed month, so the chart reads the same whenever the test runs
const TODAY = "2026-12-11";
const day = (back: number) => {
  const d = new Date(`${TODAY}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
};

const ACTIVITIES = [
  {
    id: "aaaaaaaa-0000-4000-8000-000000000001",
    title: "Walk",
    energyCost: { physical: 20, social: 0, executive: 5 },
  },
  {
    id: "aaaaaaaa-0000-4000-8000-000000000002",
    title: "Team call",
    energyCost: { physical: 0, social: 25, executive: 15 },
  },
  {
    id: "aaaaaaaa-0000-4000-8000-000000000003",
    title: "Tax return",
    energyCost: { physical: 5, social: 0, executive: 30 },
  },
] as unknown as Activity[];

const REASONS = [
  ["Coffee or food"],
  ["Settled in"],
  ["Moved around", "Coffee or food"],
  ["Something draining"],
  ["Rested"],
];
const GAPS = new Set([4, 5, 12, 19, 26]);

// Starting paces that wander, and rechecks that mostly rise
function dayPlan(back: number): StoredDayPlan {
  const date = day(back);
  const wobble = (n: number) => ((back * 37 + n * 11) % 21) - 10;
  const start = {
    physical: 45 + wobble(1),
    social: 40 + wobble(2),
    executive: 30 + wobble(3),
  };
  const rechecks = back % 3;
  const readings: CapacityReading[] = [
    { id: `${date}-0`, at: `${date}T08:10:00Z`, capacity: start },
  ];
  let level = start;
  for (let i = 1; i <= rechecks; i++) {
    const changedBy = REASONS[(back + i) % REASONS.length];
    const step = changedBy[0] === "Something draining" ? -12 : 10 + i * 2;
    level = {
      physical: Math.min(95, level.physical + step),
      social: Math.min(95, level.social + Math.round(step / 2)),
      executive: Math.min(95, level.executive + step),
    };
    readings.push({
      id: `${date}-${i}`,
      at: `${date}T${String(9 + i * 2).padStart(2, "0")}:30:00Z`,
      capacity: level,
      changedBy,
    });
  }
  return {
    dailyCapacity: level,
    capacityReadings: readings,
    plannedInstances: ACTIVITIES.slice(0, 1 + (back % 3)).map((a, i) => ({
      id: `bbbbbbbb-0000-4000-8000-0000000000${String(back).padStart(2, "0")}${i}`.slice(
        0,
        36,
      ),
      sourceActivityId: a.id,
      completed: i !== 2,
    })),
  };
}

async function openWellness(page: Page, theme: "light" | "dark") {
  await page.clock.setFixedTime(new Date(`${TODAY}T18:00:00Z`));
  const dayPlans: Record<string, StoredDayPlan> = {};
  for (let back = 0; back < 30; back++) {
    if (!GAPS.has(back)) dayPlans[day(back)] = dayPlan(back);
  }
  await seedEnergyPlannerStorage(page, { activities: ACTIVITIES, dayPlans });
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
  await page.goto("/energy-planner/wellness");
  const section = page.getByRole("region", { name: "Energy readings" });
  await section.getByRole("table").waitFor();
  await page.waitForLoadState("networkidle");
  return section;
}

for (const theme of ["light", "dark"] as const) {
  test(`energy history, ${theme}`, async ({ page }) => {
    const section = await openWellness(page, theme);
    await expect(section).toHaveScreenshot(`energy-history-${theme}.png`);
  });
}

test("energy history on a phone, with a day picked", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const section = await openWellness(page, "light");
  const chart = section.getByRole("group", { name: /^Executive/ });
  await chart.getByRole("button").nth(-2).click();
  // Just the one card (svg > plot > card): Next's dev badge sits over the
  // page's lower corner
  await expect(chart.locator("xpath=../..")).toHaveScreenshot(
    "energy-history-phone.png",
  );
});
