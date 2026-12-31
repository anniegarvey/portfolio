"use client";

import { useState } from "react";
import { useLocalPreference } from "@/hooks/useLocalPreference";
import {
  EMPTY_MAP,
  MY_MAP_KEY,
  type MyMap,
  parseMyMap,
  type TraitAnswer,
} from "@/lib/neurodiversity/traitMap/myMap";

/** The visitor's own map, kept in this browser. */
export function useMyMap() {
  const [saved, setSaved] = useLocalPreference(MY_MAP_KEY, "");
  const [failed, setFailed] = useState(false);

  const attempt = (change: () => void) => {
    try {
      change();
      setFailed(false);
      return true;
    } catch {
      // The browser blocks storage, or there's no room left
      setFailed(true);
      return false;
    }
  };

  const map = saved ? parseMyMap(saved) : EMPTY_MAP;
  const save = (next: MyMap) => attempt(() => setSaved(JSON.stringify(next)));

  return {
    /** Null when what's saved can't be read, so nothing overwrites it. */
    map,
    /** What's saved, as it is, to rescue a map that can't be read. */
    saved,
    /** Whether the last change couldn't be saved. */
    failed,
    /** Both say whether they worked. */
    save,
    remove: () =>
      attempt(() => {
        localStorage.removeItem(MY_MAP_KEY);
        // Tells this tab, as the browser only tells the others
        window.dispatchEvent(new Event("storage"));
      }),
    /** Saves the answer for one trait, unless the map can't be read. */
    answer: (id: string, next: TraitAnswer) => {
      if (map) save({ ...EMPTY_MAP, answers: { ...map.answers, [id]: next } });
    },
  };
}
