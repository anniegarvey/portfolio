import { act, renderHook } from "@testing-library/react";
import { StrictMode, useLayoutEffect, useRef } from "react";
import { describe, expect, it, vi } from "vitest";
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
