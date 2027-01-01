import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNewDay } from "./useNewDay";

const YESTERDAY = "2026-06-10";

function open(props: { currentDate?: string; busy?: boolean } = {}) {
  const onNewDay = vi.fn();
  const hook = renderHook(useNewDay, {
    initialProps: { currentDate: YESTERDAY, busy: false, onNewDay, ...props },
  });
  return { ...hook, onNewDay };
}

const comeBack = (
  when: string,
  event: "visibilitychange" | "focus" = "visibilitychange",
) =>
  act(() => {
    vi.setSystemTime(new Date(when));
    (event === "focus" ? window : document).dispatchEvent(new Event(event));
  });

describe("useNewDay", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${YESTERDAY}T22:00:00`));
  });
  afterEach(() => vi.useRealTimers());

  it.each([
    "visibilitychange",
    "focus",
  ] as const)("moves on once when someone comes back on a new day (%s)", (event) => {
    const { onNewDay } = open();

    comeBack("2026-06-11T08:00:00", event);
    comeBack("2026-06-11T09:00:00", event);

    expect(onNewDay).toHaveBeenCalledOnce();
  });

  it("does nothing when they come back the same day", () => {
    const { onNewDay } = open();

    comeBack("2026-06-10T23:59:00");

    expect(onNewDay).not.toHaveBeenCalled();
  });

  it("stays put when they had gone to another day", () => {
    const { onNewDay } = open({ currentDate: "2026-06-14" });

    comeBack("2026-06-11T08:00:00");

    expect(onNewDay).not.toHaveBeenCalled();
  });

  it("waits while the page is still hidden", () => {
    const { onNewDay } = open();
    const hidden = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("hidden");

    comeBack("2026-06-11T08:00:00");
    expect(onNewDay).not.toHaveBeenCalled();

    hidden.mockRestore();
    comeBack("2026-06-11T08:01:00");
    expect(onNewDay).toHaveBeenCalledOnce();
  });

  it("waits until they finish what they were in the middle of", () => {
    const { onNewDay, rerender } = open({ busy: true });

    comeBack("2026-06-11T08:00:00");
    expect(onNewDay).not.toHaveBeenCalled();

    rerender({ currentDate: YESTERDAY, busy: false, onNewDay });
    expect(onNewDay).toHaveBeenCalledOnce();
  });
});
