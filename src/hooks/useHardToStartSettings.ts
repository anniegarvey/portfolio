"use client";

import { useState } from "react";
import {
  DEFAULT_HARD_TO_START_SETTINGS,
  type HardToStartSettings,
  MAX_PUT_OFF_WINDOW_DAYS,
} from "@/lib/energy-planner/utils";

export const HARD_TO_START_STORAGE_KEY = "energy-planner-hard-to-start";

function clampWhole(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

// Keeps both numbers usable whatever was stored or typed
export function normaliseHardToStartSettings(
  value: Partial<HardToStartSettings> | null | undefined,
): HardToStartSettings {
  const windowDays = clampWhole(
    value?.windowDays,
    1,
    MAX_PUT_OFF_WINDOW_DAYS,
    DEFAULT_HARD_TO_START_SETTINGS.windowDays,
  );
  return {
    windowDays,
    threshold: clampWhole(
      value?.threshold,
      1,
      windowDays,
      Math.min(DEFAULT_HARD_TO_START_SETTINGS.threshold, windowDays),
    ),
  };
}

function load(): HardToStartSettings {
  try {
    const raw = localStorage.getItem(HARD_TO_START_STORAGE_KEY);
    return normaliseHardToStartSettings(raw ? JSON.parse(raw) : null);
  } catch {
    return DEFAULT_HARD_TO_START_SETTINGS;
  }
}

export function useHardToStartSettings() {
  const [settings, setSettingsState] = useState(load);

  const setSettings = (next: HardToStartSettings) => {
    const normalised = normaliseHardToStartSettings(next);
    localStorage.setItem(HARD_TO_START_STORAGE_KEY, JSON.stringify(normalised));
    setSettingsState(normalised);
  };

  return { settings, setSettings };
}
