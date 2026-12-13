"use client";

import { styled } from "next-yak";
import { type ReactNode, useId, useState } from "react";
import { ITEMS } from "@/lib/meadowmere/catalog";
import { describeItemSource } from "@/lib/meadowmere/questsModule";
import type { ItemId } from "@/lib/meadowmere/schema";

/**
 * An asked-for item on a quest or errand line. Tapping its name says where it
 * comes from, so the player needn't spend a forage trip to find out. The rest
 * of the line (counts, tick) goes in children; the hint wraps below it, so
 * the line it sits in needs `flex-wrap: wrap`.
 */
export function ItemSource({
  itemId,
  children,
}: {
  itemId: ItemId;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const hintId = useId();
  const item = ITEMS[itemId];

  return (
    <>
      <NameButton
        aria-controls={open ? hintId : undefined}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        type="button"
      >
        <span aria-hidden>{item.glyph}</span> {item.name}
      </NameButton>{" "}
      {children}
      {open && <Hint id={hintId}>{describeItemSource(itemId)}</Hint>}
    </>
  );
}

const NameButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
  text-decoration: underline dotted;
  text-underline-offset: 3px;

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
    border-radius: 2px;
  }
`;

const Hint = styled.span`
  flex-basis: 100%;
  font-size: 0.8rem;
  font-style: italic;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;
