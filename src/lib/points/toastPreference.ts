import { useSyncExternalStore } from "react";

// Whether a short note pops up each time points are earned. On unless
// switched off, from the points toggletip or the planner's settings page.

export const POINTS_TOAST_KEY = "points-toast";

let enabled: boolean | null = null;
const listeners = new Set<() => void>();

export function isPointsToastEnabled(): boolean {
  if (enabled === null) {
    try {
      enabled = localStorage.getItem(POINTS_TOAST_KEY) !== "off";
    } catch {
      enabled = true;
    }
  }
  return enabled;
}

export function setPointsToastEnabled(next: boolean): void {
  enabled = next;
  try {
    localStorage.setItem(POINTS_TOAST_KEY, next ? "on" : "off");
  } catch {
    // Storage blocked (a private window): the choice lasts until reload.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed it
  const onStorage = (e: StorageEvent) => {
    if (e.key !== POINTS_TOAST_KEY) return;
    enabled = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The toast switch, kept in step everywhere it's shown. */
export function usePointsToast(): [boolean, (next: boolean) => void] {
  const value = useSyncExternalStore(
    subscribe,
    isPointsToastEnabled,
    () => true,
  );
  return [value, setPointsToastEnabled];
}

/** The first few notes also say where points go and how to learn more. */
export const INTRO_TOASTS = 3;
export const INTRO_COUNT_KEY = "points-toast-intro-count";

/** Whether this note is one of the first few, counting it if so. */
export function takeIntroTurn(): boolean {
  try {
    const seen = Number(localStorage.getItem(INTRO_COUNT_KEY)) || 0;
    if (seen >= INTRO_TOASTS) return false;
    localStorage.setItem(INTRO_COUNT_KEY, String(seen + 1));
    return true;
  } catch {
    return false;
  }
}
