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
 * Holds a game's state: loads the save and runs the daily advance on mount,
 * then persists every change. Define `game` outside the component, so it stays
 * the same object between renders.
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
  const advancedOnMount = useRef(false);
  useEffect(() => {
    if (advancedOnMount.current) return;
    advancedOnMount.current = true;
    const result = game.advanceDay(
      game.load() ?? game.createInitialState(),
      getTodayDateString(),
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

  return { state, setState, dailyReport, clearDailyReport };
}
