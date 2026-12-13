import type { Device } from "./device";

// Days the planner has been opened on, counted once per day. The tips system
// can reuse this count.
export const VISIT_COUNT_KEY = "energy-planner-visit-count";
const LAST_VISIT_KEY = "energy-planner-last-visit";
export const INSTALL_TIP_DISMISSED_KEY = "energy-planner-install-tip-dismissed";

// The tip waits until the planner has been opened on this many days, so a
// first look isn't crowded and it goes to people who keep coming back
export const INSTALL_TIP_MIN_VISITS = 3;

/** Counts today as a visit, once per day, and returns the visit count. */
export function recordVisit(today: string): number {
  const stored = Number.parseInt(
    localStorage.getItem(VISIT_COUNT_KEY) ?? "",
    10,
  );
  const count = Number.isNaN(stored) ? 0 : stored;
  if (localStorage.getItem(LAST_VISIT_KEY) === today && count > 0) return count;
  localStorage.setItem(VISIT_COUNT_KEY, String(count + 1));
  localStorage.setItem(LAST_VISIT_KEY, today);
  return count + 1;
}

export function isInstallTipDismissed(): boolean {
  return localStorage.getItem(INSTALL_TIP_DISMISSED_KEY) === "true";
}

export function dismissInstallTip(): void {
  localStorage.setItem(INSTALL_TIP_DISMISSED_KEY, "true");
}

interface InstallTipState {
  visitCount: number;
  installed: boolean;
  dismissed: boolean;
  device: Device;
  /** The browser offered its own install prompt (beforeinstallprompt) */
  canPrompt: boolean;
}

export function shouldShowInstallTip({
  visitCount,
  installed,
  dismissed,
  device,
  canPrompt,
}: InstallTipState): boolean {
  if (installed || dismissed || visitCount < INSTALL_TIP_MIN_VISITS) {
    return false;
  }
  // Computers have no home screen: offer it only where the browser installs it
  return device !== "desktop" || canPrompt;
}
