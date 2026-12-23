import { expect, test } from "@playwright/test";
import { DEFAULT_CAPACITY, TODAY } from "../../utils/mocks";
import { goToEnergyPlannerWithSeed } from "../../utils/seed-storage";

test.describe("Energy Types - Starting pace and recheck", () => {
  test("first reading of the day is a provisional starting pace", async ({
    page,
  }) => {
    await goToEnergyPlannerWithSeed(page, {});
    const modal = page.getByRole("dialog", { name: "Starting pace" });
    await expect(modal.getByText(/not a forecast/)).toBeVisible();

    await modal.getByRole("slider", { name: "Executive" }).fill("20");
    await modal.getByText("Not sure? Notice signals").nth(2).click();
    await expect(
      modal.getByText("Can I choose between two options?"),
    ).toBeVisible();
    await modal.getByRole("button", { name: "Save starting pace" }).click();

    await page.getByRole("button", { name: "More" }).click();
    await expect(
      page.getByText(/was a provisional starting pace/),
    ).toBeVisible();
  });

  test("offers a recheck later and records what changed", async ({ page }) => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60_000).toISOString();
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: {
        [TODAY]: {
          dailyCapacity: DEFAULT_CAPACITY,
          capacityReadings: [
            { id: "start", at: twoHoursAgo, capacity: DEFAULT_CAPACITY },
          ],
        },
      },
    });

    const card = page.getByRole("note", { name: "Energy recheck" });
    await expect(card).toContainText("Update the plan, not your worth");
    await card.getByRole("button", { name: "Recheck" }).click();

    const modal = page.getByRole("dialog", { name: "Recheck your energy" });
    await modal.getByRole("slider", { name: "Physical" }).fill("90");
    await expect(modal.getByText(/was \d+ ·/)).toBeVisible();
    await modal.getByText("Coffee or food").click();
    await modal.getByRole("button", { name: "Save recheck" }).click();

    await expect(card).toBeHidden();

    await page.getByRole("link", { name: "Wellness" }).click();
    const history = page.getByRole("region", { name: "Energy readings" });
    await expect(history).toContainText("On 1 of 1 rechecked day");
    await expect(history).toContainText("Coffee or food");
  });
});
