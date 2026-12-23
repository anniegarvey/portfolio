import type { Page } from "@playwright/test";
import {
  createBurnoutCheckIn,
  DEFAULT_WARNING_SIGNS,
} from "@/lib/wellness/burnout";
import type { WellnessConfig, WellnessEntry } from "@/lib/wellness/schema";
import { DEFAULT_CAPACITY, TODAY } from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";
import { seedWellnessConfig } from "../utils/seed-wellness";
import { expect, test } from "./visual-test";

test.describe.configure({ mode: "serial" });

const MOOD = "a3f8d1c2-7b4e-4f9a-8c6d-1e2f3a4b5c6d";
const ENERGY = "b3f8d1c2-7b4e-4f9a-8c6d-1e2f3a4b5c6d";

const BURNOUT = createBurnoutCheckIn({
  daily: ["Ten minutes in a quiet, dim room", "Stim with my fidget cube"],
  weekly: ["A morning with nothing planned", "Time on a special interest"],
  afterBurnout: ["Cancel everything non-essential"],
});

const config = (anchorDate: string, withBurnout = true): WellnessConfig => ({
  enabled: true,
  anchorDate,
  frequency: 1,
  unit: "weeks",
  metrics: [
    { id: MOOD, label: "Overall mood", lowLabel: "Low", highLabel: "Great" },
    { id: ENERGY, label: "Energy", lowLabel: "Drained", highLabel: "Buzzing" },
  ],
  ...(withBurnout ? { burnout: BURNOUT } : {}),
});

const signs = (...ids: string[]) =>
  DEFAULT_WARNING_SIGNS.filter((s) => ids.includes(s.id));

const entry = (
  n: number,
  date: string,
  mood: number,
  energy: number,
  ticked: string[],
  zone: "green" | "amber" | "red",
  note?: string,
): WellnessEntry => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  date,
  metrics: [
    { metricId: MOOD, label: "Overall mood", value: mood },
    { metricId: ENERGY, label: "Energy", value: energy },
  ],
  ...(note ? { note } : {}),
  burnout: { ticked: signs(...ticked), outOf: 32, zone },
});

// Fixed dates, so the history reads the same whenever the test runs
const ENTRIES = [
  entry(1, "2026-10-27", 4, 3, [], "green"),
  entry(2, "2026-11-03", 4, 4, ["default-physical-7"], "green", "Good week."),
  entry(
    3,
    "2026-11-10",
    3,
    3,
    ["default-physical-1", "default-cognitive-1", "default-behavioural-5"],
    "green",
  ),
  entry(
    4,
    "2026-11-17",
    2,
    2,
    [
      "default-physical-1",
      "default-physical-2",
      "default-emotional-1",
      "default-cognitive-1",
      "default-cognitive-7",
      "default-behavioural-2",
    ],
    "amber",
    "Big week at work. Skipped my quiet time most days.",
  ),
];

async function seed(
  page: Page,
  theme: "light" | "dark",
  cfg: WellnessConfig,
  entries?: WellnessEntry[],
) {
  await seedEnergyPlannerStorage(page, {
    dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
  });
  await seedWellnessConfig(page, cfg, entries);
  await page.evaluate((t) => localStorage.setItem("theme", t), theme);
}

async function foldedCard(page: Page) {
  await page.goto("/energy-planner");
  const card = page.getByRole("region", {
    name: "Wellness check",
    exact: true,
  });
  await card.waitFor();
  await page.waitForLoadState("networkidle");
  return card;
}

async function openCard(page: Page) {
  const card = await foldedCard(page);
  await card.getByRole("button", { name: "Open" }).click();
  await card.getByRole("button", { name: "Save" }).waitFor();
  return card;
}

for (const theme of ["light", "dark"] as const) {
  test(`wellness check folded, ${theme}`, async ({ page }) => {
    await seed(page, theme, config("2026-01-01"));
    const card = await foldedCard(page);
    await expect(card).toHaveScreenshot(`wellness-folded-${theme}.png`);
  });

  test(`first wellness check, ${theme}`, async ({ page }) => {
    await seed(page, theme, config("2026-01-01", false));
    const card = await openCard(page);
    await expect(card).toHaveScreenshot(`wellness-first-${theme}.png`);
  });

  test(`wellness check with burnout signs, ${theme}`, async ({ page }) => {
    // Anchored in the past with no entries, so the check is due
    await seed(page, theme, config("2026-01-01"));
    const card = await openCard(page);
    await card.getByRole("button", { name: "2", exact: true }).first().click();
    for (const s of signs(
      "default-physical-1",
      "default-physical-2",
      "default-cognitive-1",
      "default-cognitive-5",
      "default-behavioural-2",
      "default-behavioural-3",
    )) {
      await card.getByRole("checkbox", { name: s.label }).check();
    }
    await expect(card).toHaveScreenshot(`wellness-card-burnout-${theme}.png`);
  });

  test(`burnout setup, ${theme}`, async ({ page }) => {
    await seed(page, theme, config("2026-01-01", false));
    const card = await openCard(page);
    await expect(card).toHaveScreenshot(`wellness-card-invite-${theme}.png`);

    await card.getByRole("button", { name: "Add a burnout check-in" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Get started" }).click();
    await dialog
      .getByRole("button", {
        name: "Add example: Ten minutes in a quiet, dim room",
      })
      .click();
    await dialog.getByRole("textbox").fill("Stim with my fidget cube");
    await dialog.getByRole("textbox").press("Enter");
    await expect(dialog).toHaveScreenshot(`burnout-setup-level-${theme}.png`);
  });

  test(`wellness history, ${theme}`, async ({ page }) => {
    // Anchored in the future, so no "next check" date that moves daily
    await seed(page, theme, config("2099-01-01"), ENTRIES);
    // Before the seeded day plan, so the energy history (which covers the
    // 30 days up to today) stays empty whatever day the test runs
    await page.clock.setFixedTime(new Date("2026-11-20T12:00:00"));
    await page.goto("/energy-planner/wellness");
    const history = page.getByRole("list", { name: "Wellness entries" });
    await history.waitFor();
    await page.waitForLoadState("networkidle");
    await history.getByText("Warning signs ticked (6 of 32)").click();
    await expect(page.locator("main")).toHaveScreenshot(
      `wellness-history-${theme}.png`,
    );
  });
}
