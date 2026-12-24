import { expect, test } from "../../utils/accessibility-test";
import { DEFAULT_CAPACITY, TODAY } from "../../utils/mocks";
import { goToEnergyPlannerWithSeed } from "../../utils/seed-storage";

test.describe("Energy Types - Custom signals and icons", () => {
  test("edited signals show up when rating that energy", async ({ page }) => {
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
    });

    await page.getByRole("button", { name: /^(Recheck|Change)$/ }).click();
    await page.getByRole("button", { name: "Manage Energy Types" }).click();
    await page.getByRole("button", { name: "Edit Social" }).click();

    const editor = page.getByRole("dialog", { name: "Edit Energy Type" });
    await editor.getByRole("radio", { name: "Leaf" }).check();
    await editor
      .getByLabel(/signals to notice/i)
      .fill("Do I want company or quiet?");
    await editor.getByRole("button", { name: "Update" }).click();
    await page.keyboard.press("Escape");

    await page.getByText("Not sure? Notice signals").nth(1).click();
    await expect(page.getByText("Do I want company or quiet?")).toBeVisible();
    await expect(
      page.getByText("Could I manage back-and-forth conversation?"),
    ).toHaveCount(0);
  });
});
