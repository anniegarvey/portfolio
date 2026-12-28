"use client";

import { styled } from "next-yak";
import { type RefObject, useLayoutEffect, useState } from "react";

interface Line {
  id: string;
  path: string;
  contrast: boolean;
}

/**
 * Curves from one trait's card to the cards it's connected to, drawn behind
 * them. Decorative: the panel lists the same connections in words.
 */
export function ConnectionLines({
  container,
  from,
  to,
}: {
  /** Holds the cards, each marked with data-trait. */
  container: RefObject<HTMLElement | null>;
  from: string;
  to: { id: string; contrast: boolean }[];
}) {
  const [lines, setLines] = useState<Line[]>([]);
  const targets = JSON.stringify(to);

  useLayoutEffect(() => {
    const box = container.current;
    if (!box) return;

    const measure = () => {
      const origin = box.getBoundingClientRect();
      const centre = (id: string) => {
        const rect = box
          .querySelector(`[data-trait="${id}"]`)
          ?.getBoundingClientRect();
        return (
          rect && {
            x: rect.x + rect.width / 2 - origin.x,
            y: rect.y + rect.height / 2 - origin.y,
            width: rect.width,
          }
        );
      };
      const start = centre(from);
      if (!start) return setLines([]);
      setLines(
        (JSON.parse(targets) as typeof to).flatMap(({ id, contrast }) => {
          const end = centre(id);
          if (!end) return [];
          // Cards in one column would hide a straight line, so bow it out
          // towards the middle, past their edge
          const sameColumn = Math.abs(end.x - start.x) < 1;
          const inwards = start.x > origin.width / 2 ? -1 : 1;
          const middle = sameColumn
            ? start.x + inwards * start.width * 0.75
            : (start.x + end.x) / 2;
          const path = `M${start.x} ${start.y} C${middle} ${start.y} ${middle} ${end.y} ${end.x} ${end.y}`;
          return { id, contrast, path };
        }),
      );
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [container, from, targets]);

  return (
    <Overlay aria-hidden="true">
      {lines.map(({ id, path, contrast }) => (
        <path d={path} data-contrast={contrast} key={id} />
      ))}
    </Overlay>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Overlay = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;

  path {
    fill: none;
    stroke: light-dark(var(--color-primary-500), var(--color-primary-400));
    stroke-width: 2;
  }

  path[data-contrast="true"] {
    stroke-dasharray: 6 6;
  }
`;
