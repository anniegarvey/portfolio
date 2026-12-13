import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useLocalPreference } from "./useLocalPreference";

describe("useLocalPreference", () => {
  beforeEach(() => localStorage.clear());

  it("reads the fallback until something is stored", () => {
    const { result } = renderHook(() => useLocalPreference("k", "on"));
    expect(result.current[0]).toBe("on");
  });

  it("reads what's stored", () => {
    localStorage.setItem("k", "off");
    const { result } = renderHook(() => useLocalPreference("k", "on"));
    expect(result.current[0]).toBe("off");
  });

  it("stores a change and shares it with other readers of the key", () => {
    const a = renderHook(() => useLocalPreference("k", "on"));
    const b = renderHook(() => useLocalPreference("k", "on"));

    act(() => a.result.current[1]("off"));

    expect(localStorage.getItem("k")).toBe("off");
    expect(b.result.current[0]).toBe("off");
  });

  it("follows a change made in another tab", () => {
    const { result } = renderHook(() => useLocalPreference("k", "on"));

    act(() => {
      localStorage.setItem("k", "off");
      window.dispatchEvent(new StorageEvent("storage", { key: "k" }));
    });

    expect(result.current[0]).toBe("off");
  });
});
