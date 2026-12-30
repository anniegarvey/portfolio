import {
  expect,
  test,
  violationFingerprints,
} from "../../utils/accessibility-test";
import { DEFAULT_CAPACITY, TODAY } from "../../utils/mocks";
import { goToEnergyPlannerWithSeed } from "../../utils/seed-storage";

test.describe("Tips", () => {
  test.beforeEach(async ({ page }) => {
    // Tests start with tips off; turn them on as they are by default
    await page.goto("/");
    await page.evaluate(() =>
      localStorage.setItem("energy-planner-tips", "on"),
    );
    await goToEnergyPlannerWithSeed(page, {
      dayPlans: { [TODAY]: { dailyCapacity: DEFAULT_CAPACITY } },
    });
    // The tip waits in the energy check-in, so the plan stays clear
    await expect(page.getByRole("note", { name: "Tip" })).toHaveCount(0);
    await page.getByRole("button", { name: "Change" }).click();
  });

  test("shows in the energy check-in and links to what it's about", async ({
    page,
  }) => {
    const tip = page
      .getByRole("dialog", { name: "Starting pace" })
      .getByRole("note", { name: "Tip" });
    await expect(tip).toContainText("Low energy readings are fine");
    await tip.getByRole("link", { name: "How a day works" }).click();
    await expect(
      page.getByRole("heading", { name: "How a day works" }),
    ).toBeVisible();
  });

  test("leads to the setting for how finished activities look", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    const tip = page.getByRole("note", { name: "Tip" });
    for (let i = 0; i < 3; i++) {
      await tip.getByRole("button", { name: "Next tip" }).click();
    }
    await tip.getByRole("link", { name: "Choose an effect" }).click();
    await expect(
      page.getByLabel("When you finish an activity"),
    ).toBeInViewport();
  });

  test("can be hidden for the day, or switched off in settings", async ({
    page,
  }) => {
    const tip = page.getByRole("note", { name: "Tip" });
    await tip.getByRole("button", { name: "Next tip" }).click();
    await expect(tip).toContainText("tiny first step");

    await tip.getByRole("button", { name: "Hide tips for today" }).click();
    await expect(tip).toHaveCount(0);

    await page.goto("/energy-planner/settings");
    await page.getByRole("switch", { name: "Show tips" }).click();
    await expect(
      page.getByRole("switch", { name: "Show tips" }),
    ).not.toBeChecked();
  });

  test("can be hidden for good, and brought back in settings", async ({
    page,
  }) => {
    const tip = page.getByRole("note", { name: "Tip" });
    const dismiss = tip.getByRole("button", { name: "Don't show again" });
    await dismiss.click();
    await expect(tip).toContainText("won't show again");
    // The keyboard stays put, so it can be undone straight away
    await expect(tip.getByRole("button", { name: "Undo" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(tip).toContainText("Low energy readings are fine");
    await dismiss.click();

    await page.reload();
    await page.getByRole("button", { name: "Change" }).click();
    await expect(tip).toContainText("tiny first step");

    await page.goto("/energy-planner/settings");
    await expect(page.getByText("You've hidden 1 tip.")).toBeVisible();
    await page.getByRole("button", { name: "Bring back hidden tips" }).click();
    await expect(page.getByText("You haven't hidden any tips.")).toBeVisible();

    await page.goto("/energy-planner");
    await page.getByRole("button", { name: "Change" }).click();
    await expect(tip).toContainText("Low energy readings are fine");
  });

  test("has no automatically detectable accessibility issues", async ({
    page,
    makeAxeBuilder,
  }) => {
    await expect(page.getByRole("note", { name: "Tip" })).toBeVisible();
    const results = await makeAxeBuilder().analyze();
    expect(violationFingerprints(results)).toMatchSnapshot();
  });
});
