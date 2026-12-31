"use client";

import { styled } from "next-yak";
import type { MouseEvent } from "react";

/** A source's number, which goes to it in the list of sources. */
export function SourceRef({ id, number }: { id: string; number: number }) {
  const hash = `#source-${id}`;

  /**
   * Next.js can't come back to a page from an address that the browser added by
   * itself, so this copies its notes about the page over to the new address.
   */
  const go = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const { state } = window.history;
    window.location.hash = hash;
    window.history.replaceState(state, "");
  };

  return (
    <Anchor aria-label={`Source ${number}`} href={hash} onClick={go}>
      [{number}]
    </Anchor>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Anchor = styled.a`
  margin-left: 3px;
  font-size: 0.8em;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));
`;
