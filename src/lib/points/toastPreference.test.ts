import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  INTRO_COUNT_KEY,
  INTRO_TOASTS,
  POINTS_TOAST_KEY,
  setPointsToastEnabled,
  takeIntroTurn,
  usePointsToast,
} from "./toastPreference";

describe("usePointsToast", () => {
  afterEach(() => {
    cleanup();
    setPointsToastEnabled(true);
    localStorage.removeItem(POINTS_TOAST_KEY);
  });

  it("is on until switched off", () => {
    const { result } = renderHook(() => usePointsToast());
    expect(result.current[0]).toBe(true);
  });

  it("remembers being switched off", () => {
    const { result } = renderHook(() => usePointsToast());
    act(() => result.current[1](false));
    expect(result.current[0]).toBe(false);
    expect(localStorage.getItem(POINTS_TOAST_KEY)).toBe("off");
  });

  it("follows a change made in another tab", () => {
    const { result } = renderHook(() => usePointsToast());
    act(() => {
      localStorage.setItem(POINTS_TOAST_KEY, "off");
      window.dispatchEvent(
        new StorageEvent("storage", { key: POINTS_TOAST_KEY }),
      );
    });
    expect(result.current[0]).toBe(false);
  });

  it("ignores other keys changing in another tab", () => {
    const { result } = renderHook(() => usePointsToast());
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "theme" }));
    });
    expect(result.current[0]).toBe(true);
  });
});

describe("takeIntroTurn", () => {
  afterEach(() => localStorage.removeItem(INTRO_COUNT_KEY));

  it("says yes for the first few notes only", () => {
    const turns = Array.from({ length: INTRO_TOASTS + 2 }, takeIntroTurn);
    expect(turns).toEqual([...Array(INTRO_TOASTS).fill(true), false, false]);
  });
});
