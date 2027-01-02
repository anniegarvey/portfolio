"use client";

import { styled } from "next-yak";
import { useState } from "react";
import { Button } from "@/components/Button";
import type { MyMap } from "@/lib/neurodiversity/traitMap/myMap";
import { ReplaceMap } from "./ReplaceMap";
import { useMyMap } from "./useMyMap";
import { useSharedMap } from "./useSharedMap";

/** Says whose map this is when someone has opened a share link. */
export function SharedBar() {
  const { saved, failed, save } = useMyMap();
  const { isShared, sharedMap, leave } = useSharedMap();
  const [replaceWith, setReplaceWith] = useState<MyMap | null>(null);
  if (!isShared) return null;

  const keep = (map: MyMap) => {
    setReplaceWith(null);
    if (save(map)) leave();
  };

  return (
    <Bar data-no-print>
      <p>
        {sharedMap
          ? "You’re looking at a map that was shared as a link. It hasn’t changed your own."
          : "This link’s map can’t be read. Part of the link may be missing."}
      </p>
      {failed && (
        <p role="alert">
          That couldn’t be saved. Your browser may be blocking storage for this
          site, or be out of space.
        </p>
      )}
      {sharedMap && (
        <Button
          intent="secondary"
          onClick={() => (saved ? setReplaceWith(sharedMap) : keep(sharedMap))}
          size="sm"
        >
          Save as my map
        </Button>
      )}
      <Button intent="secondary" onClick={leave} size="sm">
        Go to my own map
      </Button>
      <ReplaceMap
        onClose={() => setReplaceWith(null)}
        onReplace={keep}
        replaceWith={replaceWith}
      />
    </Bar>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Bar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  font-size: var(--text-md);
  line-height: 1.4;
  background: light-dark(var(--color-primary-100), var(--color-primary-950));

  p {
    flex: 1 1 260px;
  }
`;
