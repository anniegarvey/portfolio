import { useCallback, useEffect, useRef, useState } from "react";
import { getTodayDateString } from "@/lib/date";

/** How one game is saved, loaded and moved on to a new day. */
export type GameSave<State, Report> = {
  /**
   * Rendered on the server and on the first client render, so it must be
   * identical on both. The real save replaces it on mount.
   */
  emptyState: State;
  load: () => State | null;
  save: (state: State) => void;
  createInitialState: () => State;
  /** The daily advance. Its report is null when today's has already run. */
  advanceDay: (
    state: State,
    today: string,
  ) => { state: State; report: Report | null };
};

/**
 * Holds a game's state: loads the save and runs the daily advance on mount and
 * whenever the player comes back on a new day, and persists every change.
 * Define `game` outside the component, so it stays the same object between
 * renders.
 */
export function useGameSave<State, Report>(game: GameSave<State, Report>) {
  const [state, setStateRaw] = useState<State>(game.emptyState);
  const [dailyReport, setDailyReport] = useState<Report | null>(null);
  const clearDailyReport = useCallback(() => setDailyReport(null), []);

  // Set by the first real write, so the mount load below can tell whether
  // anything has already replaced the empty state.
  const stateWritten = useRef(false);

  // Persist every state change
  const setState = useCallback(
    (updater: (prev: State) => State) => {
      stateWritten.current = true;
      setStateRaw((prev) => {
        const next = updater(prev);
        game.save(next);
        return next;
      });
    },
    [game],
  );

  // Load the save and run the daily advance on mount (client-only).
  // Ref-guarded so dev strict-mode's second effect run can't advance again
  // (an advance may roll RNG) or overwrite the report.
  const checkedOn = useRef<string | null>(null);
  useEffect(() => {
    if (checkedOn.current !== null) return;
    const today = getTodayDateString();
    checkedOn.current = today;
    const result = game.advanceDay(
      game.load() ?? game.createInitialState(),
      today,
    );
    // `result` is a snapshot of the save as it was before this point, and
    // under load a write can beat it here — `setState` persists inside its
    // updater, so the read above can still see the pre-write save. Applying
    // the snapshot anyway would restore the old save to state and
    // localStorage alike, and show a digest for the day it just discarded,
    // so anything already written wins.
    if (stateWritten.current) return;
    setState(() => result.state);
    if (result.report !== null) setDailyReport(result.report);
  }, [game, setState]);

  // A phone can keep the page open in the background for days, so a new day
  // also starts when the player comes back to it. Not on the stroke of
  // midnight, which would change things under someone still playing.
  useEffect(() => {
    const onReturn = () => {
      const today = getTodayDateString();
      if (document.visibilityState === "hidden" || checkedOn.current === today)
        return;
      checkedOn.current = today;
      // From the save rather than the state here, as another tab may have
      // started the day already and played on.
      const result = game.advanceDay(
        game.load() ?? game.createInitialState(),
        today,
      );
      setState(() => result.state);
      setDailyReport(result.report);
    };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
    };
  }, [game, setState]);

  return { state, setState, dailyReport, clearDailyReport };
}
