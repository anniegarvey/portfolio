"use client";

import { useLocalPreference } from "@/hooks/useLocalPreference";

/** Whether drafts are listed. Shared by every view of the trait map. */
export function useShowDrafts(): [boolean, (show: boolean) => void] {
  const [value, setValue] = useLocalPreference("trait-map-drafts", "hide");
  return [value === "show", (show) => setValue(show ? "show" : "hide")];
}

/** Leaves out hidden drafts, and any group that has nothing else. */
export function useShownGroups<
  Item extends { status: string },
  Group extends { traits: Item[] },
>(groups: Group[]) {
  const [showDrafts] = useShowDrafts();
  return {
    shown: groups
      .map((group) => ({
        ...group,
        traits: group.traits.filter(
          ({ status }) => showDrafts || status === "reviewed",
        ) as Group["traits"],
      }))
      .filter(({ traits }) => traits.length > 0),
    draftCount: groups
      .flatMap(({ traits }) => traits)
      .filter(({ status }) => status === "draft").length,
  };
}
