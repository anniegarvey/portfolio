import { expect, type Page, test } from "@playwright/test";
import {
  mockOneOffActivity,
  mockPlannedInstance,
  mockStoredDayPlan,
  TODAY,
} from "../utils/mocks";
import { seedEnergyPlannerStorage } from "../utils/seed-storage";

test.describe.configure({ mode: "serial" });

// Safari on an iPhone, outside the Home Screen app: no Notification API
test.use({
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  viewport: { width: 390, height: 844 },
});

async function openPlanner(page: Page, theme: "light" | "dark") {
  await page.addInitScript(() => {
    // @ts-expect-error Safari tabs on iPhone have no Notification API
    delete window.Notification;
  });
  await seedEnergyPlannerStorage(page, {
    activities: [mockOneOffActivity],
    dayPlans: {
      [TODAY]: mockStoredDayPlan([mockPlannedInstance(mockOneOffActivity.id)]),
    },
  });
  await page.evaluate((t) => {
    localStorage.setItem("theme", t);
    // Opened on two earlier days, so this is the third visit
    localStorage.setItem("energy-planner-visit-count", "2");
    localStorage.setItem("energy-planner-last-visit", "2000-01-01");
  }, theme);
  await page.goto("/energy-planner");
  await page.getByText(mockOneOffActivity.title).first().waitFor();
  await page.waitForLoadState("networkidle");
}

for (const theme of ["light", "dark"] as const) {
  test(`install tip on the third visit, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    await expect(
      page.getByRole("note", { name: "Add to your home screen" }),
    ).toHaveScreenshot(`install-tip-${theme}.png`);
  });

  test(`reminder hint on iPhone, ${theme}`, async ({ page }) => {
    await openPlanner(page, theme);
    await page
      .getByRole("button", { name: mockOneOffActivity.title, exact: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Edit Activity" });
    const toggle = dialog.getByRole("button", {
      name: "Reminders on each device",
    });
    await toggle.scrollIntoViewIfNeeded();
    await expect(
      dialog.getByText(/need the planner on your Home Screen/),
    ).toBeVisible();
    await toggle.click();
    await dialog.getByText("Computer:").scrollIntoViewIfNeeded();
    // Next's dev badge sits over the dialog's corner on a phone
    await page.addStyleTag({ content: "nextjs-portal { display: none; }" });
    // The field, its hint and the open toggletip
    await expect(dialog).toHaveScreenshot(`reminder-hint-${theme}.png`);
  });
}
