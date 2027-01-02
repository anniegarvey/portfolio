"use client";

import Link from "next/link";
import type { ScorableTrait } from "@/lib/neurodiversity/traitMap/myMap";
import { ScorePicker } from "./ScorePicker";
import { useMyMap } from "./useMyMap";

/** The questions about a trait, on its own page. */
export function TraitScore({ trait }: { trait: ScorableTrait }) {
  const { map, failed, answer } = useMyMap();
  const constellation = "/neurodiversity/trait-map";
  if (!map) {
    return (
      <p>
        Your saved map can’t be read, so it can’t be changed here. You can
        export or delete it from the menu on{" "}
        <Link href={constellation}>the constellation</Link>.
      </p>
    );
  }
  const current = map.answers[trait.id];
  return (
    <>
      <ScorePicker
        current={current}
        onAnswer={(next) => answer(trait.id, next)}
        trait={trait}
      />
      {failed && (
        <p role="alert">
          That change couldn’t be saved. Your browser may be blocking storage
          for this site, or be out of space.
        </p>
      )}
      <p>
        {current ? "Saved" : "Your answer is saved"} only in this browser.{" "}
        <Link href={`${constellation}?trait=${trait.id}`}>
          See it in the constellation
        </Link>
      </p>
    </>
  );
}
