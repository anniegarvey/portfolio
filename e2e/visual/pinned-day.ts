import type { Page } from "@playwright/test";

// Dates on screen change width from day to day, which shifts what's around
// them even when masked. Specs that show one run on this day instead.
export const TODAY = "2026-12-14";
export const YESTERDAY = "2026-12-13";

export const pinDay = (page: Page) =>
  page.clock.setFixedTime(new Date(`${TODAY}T10:00:00`));
