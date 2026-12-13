"use client";

// A client component because the planner's utils pull in drag-and-drop code
// that can't load on the server
import {
  DEFAULT_HARD_TO_START_SETTINGS,
  HARD_TO_START_THRESHOLD,
} from "@/lib/energy-planner/utils";

export function HardToStartRule() {
  const { threshold, windowDays } = DEFAULT_HARD_TO_START_SETTINGS;
  return (
    <p>
      Some tasks are hard to begin even when you have the energy. The planner
      treats an activity as hard to start if you rate how hard it is to start at{" "}
      {HARD_TO_START_THRESHOLD} or more, or once you&apos;ve put it off on{" "}
      {threshold} days out of the last {windowDays}. You can change those
      numbers in Settings.
    </p>
  );
}
