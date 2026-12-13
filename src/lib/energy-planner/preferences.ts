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
