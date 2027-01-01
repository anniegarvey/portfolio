"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { getTodayDateString } from "@/lib/date";

interface NewDayOptions {
  /** The day on screen. */
  currentDate: string;
  /** Holds the move back, so it can't interrupt something half done. */
  busy: boolean;
  onNewDay: () => void;
}

/**
 * Calls `onNewDay` when someone comes back to a page left open since an
 * earlier day, as a phone app often is, if it was showing that day's "today".
 * Not at midnight itself, which would move the plan under someone using it.
 */
export function useNewDay({ currentDate, busy, onNewDay }: NewDayOptions) {
  const [today, setToday] = useState(getTodayDateString);
  const [isDue, setIsDue] = useState(false);

  const handleReturn = useEffectEvent(() => {
    const now = getTodayDateString();
    if (document.visibilityState === "hidden" || now === today) return;
    if (currentDate === today) setIsDue(true);
    setToday(now);
  });

  useEffect(() => {
    const onReturn = () => handleReturn();
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
    };
  }, []);

  const moveOn = useEffectEvent(onNewDay);
  useEffect(() => {
    if (!isDue || busy) return;
    setIsDue(false);
    moveOn();
  }, [isDue, busy]);
}
