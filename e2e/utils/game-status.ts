import type { Page } from "@playwright/test";

/**
 * The game's own status message. Every page also has the points note's live
 * region, which sits empty until points are earned, so skip empty ones.
 */
export function gameStatus(page: Page) {
  return page.getByRole("status").filter({ hasText: /\S/ });
}
