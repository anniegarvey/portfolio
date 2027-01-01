import { act, renderHook } from "@testing-library/react";
import { StrictMode, useLayoutEffect, useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getTodayDateString } from "@/lib/date";
import { type GameSave, useGameSave } from "./useGameSave";

type Farm = { eggs: number };

function makeGame(overrides?: Partial<GameSave<Farm, string>>) {
  return {
    emptyState: { eggs: 0 },
    load: vi.fn((): Farm | null => ({ eggs: 5 })),
    save: vi.fn(),
    createInitialState: vi.fn(() => ({ eggs: 1 })),
    advanceDay: vi.fn((state: Farm) => ({
      state: { eggs: state.eggs + 10 },
      report: "laid ten" as string | null,
    })),
    ...overrides,
  };
}

describe("useGameSave", () => {
  it("loads the save, advances it to today, and saves and reports the result", () => {
    const game = makeGame();
    const { result } = renderHook(() => useGameSave(game));

    expect(game.advanceDay).toHaveBeenCalledWith(
      { eggs: 5 },
      getTodayDateString(),
    );
    expect(result.current.state).toEqual({ eggs: 15 });
    expect(result.current.dailyReport).toBe("laid ten");
    expect(game.save).toHaveBeenLastCalledWith({ eggs: 15 });
  });

  it("starts a new game when there is no save", () => {
    const game = makeGame({ load: () => null });
    const { result } = renderHook(() => useGameSave(game));

    expect(result.current.state).toEqual({ eggs: 11 });
  });

  it("reports nothing when today's advance has already run", () => {
    const game = makeGame({
      advanceDay: (state) => ({ state, report: null }),
    });
    const { result } = renderHook(() => useGameSave(game));

    expect(result.current.state).toEqual({ eggs: 5 });
    expect(result.current.dailyReport).toBeNull();
  });

  it("saves every change", () => {
    const game = makeGame();
    const { result } = renderHook(() => useGameSave(game));

    act(() => result.current.setState((prev) => ({ eggs: prev.eggs + 1 })));

    expect(result.current.state).toEqual({ eggs: 16 });
    expect(game.save).toHaveBeenLastCalledWith({ eggs: 16 });
  });

  it("clears the report without touching the state", () => {
    const game = makeGame();
    const { result } = renderHook(() => useGameSave(game));

    act(() => result.current.clearDailyReport());

    expect(result.current.dailyReport).toBeNull();
    expect(result.current.state).toEqual({ eggs: 15 });
  });

  it("advances once when strict mode runs effects twice", () => {
    const game = makeGame();
    renderHook(() => useGameSave(game), { wrapper: StrictMode });

    expect(game.advanceDay).toHaveBeenCalledOnce();
  });

  it("keeps a write that landed before the mount load, and drops the report", () => {
    const game = makeGame();
    const { result } = renderHook(() => {
      const saved = useGameSave(game);
      const { setState } = saved;
      const written = useRef(false);
      // Layout effects run before the hook's own load, which is the race.
      useLayoutEffect(() => {
        if (written.current) return;
        written.current = true;
        setState(() => ({ eggs: 99 }));
      }, [setState]);
      return saved;
    });

    expect(result.current.state).toEqual({ eggs: 99 });
    expect(result.current.dailyReport).toBeNull();
    expect(game.save).toHaveBeenLastCalledWith({ eggs: 99 });
  });
});

describe("useGameSave left open into another day", () => {
  afterEach(() => vi.useRealTimers());

  /** A game kept in memory the way localStorage would, advancing once a day. */
  function makeSavedGame() {
    let saved: Farm | null = { eggs: 5 };
    let advancedOn = "";
    return makeGame({
      load: vi.fn(() => saved),
      save: vi.fn((next: Farm) => {
        saved = next;
      }),
      advanceDay: vi.fn((state: Farm, today: string) => {
        if (advancedOn === today) return { state, report: null };
        advancedOn = today;
        return { state: { eggs: state.eggs + 10 }, report: `laid ${today}` };
      }),
    });
  }

  function openOn(date: string, game: GameSave<Farm, string>) {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${date}T22:00:00`));
    return renderHook(() => useGameSave(game));
  }

  const comeBack = (
    when: string,
    event: "visibilitychange" | "focus" = "visibilitychange",
  ) =>
    act(() => {
      vi.setSystemTime(new Date(when));
      const target = event === "focus" ? window : document;
      target.dispatchEvent(new Event(event));
    });

  it.each([
    "visibilitychange",
    "focus",
  ] as const)("starts the new day when the player comes back (%s)", (event) => {
    const game = makeSavedGame();
    const { result } = openOn("2026-06-10", game);
    act(() => result.current.clearDailyReport());

    comeBack("2026-06-11T08:00:00", event);

    expect(result.current.state).toEqual({ eggs: 25 });
    expect(result.current.dailyReport).toBe("laid 2026-06-11");
    expect(game.save).toHaveBeenLastCalledWith({ eggs: 25 });
  });

  it("changes nothing when the player comes back the same day", () => {
    const game = makeSavedGame();
    const { result } = openOn("2026-06-10", game);
    vi.mocked(game.load).mockClear();

    comeBack("2026-06-10T23:59:00");

    expect(game.load).not.toHaveBeenCalled();
    expect(result.current.state).toEqual({ eggs: 15 });
    expect(result.current.dailyReport).toBe("laid 2026-06-10");
  });

  it("waits while the page is still hidden", () => {
    const game = makeSavedGame();
    const { result } = openOn("2026-06-10", game);
    const hidden = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("hidden");

    comeBack("2026-06-11T08:00:00");
    expect(result.current.state).toEqual({ eggs: 15 });

    hidden.mockRestore();
    comeBack("2026-06-11T08:01:00");
    expect(result.current.state).toEqual({ eggs: 25 });
  });

  it("picks up a day already started in another tab", () => {
    const game = makeSavedGame();
    const { result } = openOn("2026-06-10", game);
    // The other tab advanced the day and played on.
    game.advanceDay({ eggs: 0 }, "2026-06-11");
    game.save({ eggs: 40 });

    comeBack("2026-06-11T08:00:00");

    expect(result.current.state).toEqual({ eggs: 40 });
    expect(result.current.dailyReport).toBeNull();
  });
});
