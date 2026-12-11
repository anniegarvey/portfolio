import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  HARD_TO_START_STORAGE_KEY,
  normaliseHardToStartSettings,
  useHardToStartSettings,
} from "./useHardToStartSettings";

afterEach(() => localStorage.clear());

describe("normaliseHardToStartSettings", () => {
  it("defaults to 7 put-off days in the last 60", () => {
    expect(normaliseHardToStartSettings(null)).toEqual({
      windowDays: 60,
      threshold: 7,
    });
  });

  it("rounds and keeps both numbers in range", () => {
    expect(
      normaliseHardToStartSettings({ windowDays: 400, threshold: 0 }),
    ).toEqual({ windowDays: 365, threshold: 1 });
    expect(
      normaliseHardToStartSettings({ windowDays: 5.4, threshold: 9 }),
    ).toEqual({ windowDays: 5, threshold: 5 });
    expect(
      normaliseHardToStartSettings({
        windowDays: Number.NaN,
        threshold: Number.NaN,
      }),
    ).toEqual({ windowDays: 60, threshold: 7 });
    expect(normaliseHardToStartSettings({ windowDays: 3 })).toEqual({
      windowDays: 3,
      threshold: 3,
    });
  });
});

describe("useHardToStartSettings", () => {
  it("loads saved settings", () => {
    localStorage.setItem(
      HARD_TO_START_STORAGE_KEY,
      JSON.stringify({ windowDays: 30, threshold: 4 }),
    );
    const { result } = renderHook(() => useHardToStartSettings());
    expect(result.current.settings).toEqual({ windowDays: 30, threshold: 4 });
  });

  it("falls back to the defaults when the saved value is broken", () => {
    localStorage.setItem(HARD_TO_START_STORAGE_KEY, "{not json");
    const { result } = renderHook(() => useHardToStartSettings());
    expect(result.current.settings).toEqual({ windowDays: 60, threshold: 7 });
  });

  it("saves changes", () => {
    const { result } = renderHook(() => useHardToStartSettings());
    act(() => result.current.setSettings({ windowDays: 14, threshold: 20 }));
    expect(result.current.settings).toEqual({ windowDays: 14, threshold: 14 });
    expect(
      JSON.parse(localStorage.getItem(HARD_TO_START_STORAGE_KEY) ?? ""),
    ).toEqual({ windowDays: 14, threshold: 14 });
  });
});
