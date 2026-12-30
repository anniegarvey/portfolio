import { HARD_TO_START_STORAGE_KEY } from "@/hooks/useHardToStartSettings";
import { POINTS_TOAST_KEY } from "@/lib/points/toastPreference";
import { HIDDEN_TIPS_KEY, TIP_LOG_KEY, TIPS_KEY } from "./tips";

/** Planner settings kept in localStorage (see useLocalPreference). */

/** "off" stops the installed app focusing the jot box on open (#254). */
export const JOT_AUTOFOCUS_KEY = "energy-planner-jot-autofocus";

/** Where the starting pace sliders sit before you move them, in percent. */
export const SLIDER_START_KEY = "energy-planner-slider-start";
export const SLIDER_START_OPTIONS = [0, 25, 50] as const;
// 0 on purpose: a higher start nudges a groggy morning towards a higher number
export const DEFAULT_SLIDER_START = 0;

export function parseSliderStart(value: string): number {
  const n = Number(value);
  return (SLIDER_START_OPTIONS as readonly number[]).includes(n)
    ? n
    : DEFAULT_SLIDER_START;
}

/** How an activity looks once it's finished: see FinishFlourish. */
export const FINISHED_LOOK_KEY = "energy-planner-finished-look";
export const FINISHED_LOOKS = ["flower", "paint", "plain"] as const;
export type FinishedLook = (typeof FINISHED_LOOKS)[number];
export const DEFAULT_FINISHED_LOOK: FinishedLook = "flower";

export function parseFinishedLook(value: string): FinishedLook {
  return FINISHED_LOOKS.find((look) => look === value) ?? DEFAULT_FINISHED_LOOK;
}

/** The order ideas are listed in on the ideas shelf. */
export const IDEA_SORT_KEY = "energy-planner-idea-sort";

/**
 * Every planner setting that backups carry: add a new setting's key here.
 * Theme and sound mute are left out on purpose, so they can differ between
 * devices.
 */
export const BACKED_UP_SETTINGS: readonly string[] = [
  SLIDER_START_KEY,
  JOT_AUTOFOCUS_KEY,
  TIPS_KEY,
  HIDDEN_TIPS_KEY,
  // So a second device doesn't start the tips again
  TIP_LOG_KEY,
  POINTS_TOAST_KEY,
  HARD_TO_START_STORAGE_KEY,
  IDEA_SORT_KEY,
  FINISHED_LOOK_KEY,
  // How many ideas the shelf shows a page
  "energy-planner-ideas-per-page",
];

/** The settings changed on this device, by storage key, as stored. */
export function loadPlannerSettings(): Record<string, string> {
  return Object.fromEntries(
    BACKED_UP_SETTINGS.flatMap((key) => {
      const value = localStorage.getItem(key);
      return value === null ? [] : [[key, value]];
    }),
  );
}

/** Stores settings from a backup, skipping any this version doesn't know. */
export function savePlannerSettings(settings: Record<string, string>): void {
  for (const key of BACKED_UP_SETTINGS) {
    if (key in settings) localStorage.setItem(key, settings[key]);
  }
}
