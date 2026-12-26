"use client";

import { useLocalPreference } from "@/hooks/useLocalPreference";

/** Whether drafts are listed. Shared by every view of the trait map. */
export function useShowDrafts(): [boolean, (show: boolean) => void] {
  const [value, setValue] = useLocalPreference("trait-map-drafts", "hide");
  return [value === "show", (show) => setValue(show ? "show" : "hide")];
}
