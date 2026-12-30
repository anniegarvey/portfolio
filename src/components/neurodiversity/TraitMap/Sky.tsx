"use client";

import { styled } from "next-yak";
import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import {
  type Box,
  type ConstellationGroup,
  type ConstellationTrait,
  dragView,
  fitView,
  groupCorners,
  groupRadius,
  namesThatFit,
  type Point,
  type Size,
  splitName,
  toScreen,
  type View,
  zoomView,
} from "@/lib/neurodiversity/traitMap/constellation";
import type { MyMap } from "@/lib/neurodiversity/traitMap/myMap";
import { EffectMark } from "./EffectMark";

/** Links join two traits that both score at least this, to keep it calm. */
const LINK_FROM = 3;
/** Zoomed out further than this, only the biggest stars are named. */
const FAR = 0.4;
/** How near to a star a click or a tap has to be, in pixels. */
const REACH = 26;

interface SkyProps {
  ref: RefObject<SVGSVGElement | null>;
  groups: ConstellationGroup[];
  answers: MyMap["answers"];
  selectedId: string;
  /** Null until the sky has been measured. */
  view: View | null;
  size: Size | null;
  onView: (next: (view: View, size: Size) => View) => void;
  onShowEverything: () => void;
  onGroup: (group: ConstellationGroup) => void;
  /** An empty string selects nothing. */
  onSelect: (id: string) => void;
}

interface DrawnStar {
  trait: ConstellationTrait;
  /** Undefined when it's not answered, not sure or skipped. */
  score?: number;
  radius: number;
  at: Point;
}

/** The constellation itself, which can be dragged and zoomed. */
export function Sky(props: SkyProps) {
  const { ref, groups, answers, selectedId, view, size } = props;
  const gestures = useGestures(props);

  return (
    <Canvas
      aria-label="Your constellation. Arrow keys move it, plus and minus zoom, and 0 shows everything. Find a trait with the menu above."
      // Arrow keys are for moving, not for reading what's inside
      role="application"
      tabIndex={0}
      {...gestures}
      ref={ref}
    >
      {view && size && (
        <Drawing
          answers={answers}
          groups={groups}
          selectedId={selectedId}
          size={size}
          view={view}
        />
      )}
    </Canvas>
  );
}

/** A sheet of paper, in units that make the names about 7pt on A4. */
const PAPER: Size = { width: 1000, height: 1040 };

/** All of the constellation, naming every score as paper can't zoom in. */
export function PaperSky({
  groups,
  answers,
}: Pick<SkyProps, "groups" | "answers">) {
  return (
    <Sheet
      aria-label="Your constellation"
      role="img"
      viewBox={`0 0 ${PAPER.width} ${PAPER.height}`}
    >
      <Drawing
        answers={answers}
        groups={groups}
        isPaper
        selectedId=""
        size={PAPER}
        view={fitView(groups.flatMap(groupCorners), PAPER)}
      />
    </Sheet>
  );
}

/** Where a group's name goes: on its circle, but kept on screen. */
function groupName(group: ConstellationGroup, view: View, size: Size) {
  const at = toScreen(view, size, group.centre);
  const radius = groupRadius(group) * view.zoom;
  const half = group.name.length * 4.4;
  const near = at.x > -40 && at.x < size.width + 40;
  const x = near
    ? Math.max(half + 4, Math.min(size.width - half - 4, at.x))
    : at.x;
  const y = Math.max(at.y - radius + 4, Math.min(20, at.y + radius - 20));
  return {
    x,
    y,
    box: { left: x - half, right: x + half, top: y - 15, bottom: y + 6 },
  };
}

function Drawing({
  groups,
  answers,
  selectedId,
  view,
  size,
  isPaper = false,
}: Pick<SkyProps, "groups" | "answers" | "selectedId"> & {
  view: View;
  size: Size;
  isPaper?: boolean;
}) {
  const stars = groups
    .flatMap(({ traits }) => traits)
    .map((trait) => {
      const answer = answers[trait.id]?.answer;
      const score = typeof answer === "number" ? answer : undefined;
      return {
        trait,
        score,
        radius: starRadius(score, view.zoom),
        at: toScreen(view, size, trait.place),
      };
    });
  const byId = new Map(stars.map((star) => [star.trait.id, star]));
  const selected = byId.get(selectedId);
  const bright = new Set([
    selectedId,
    ...(selected?.trait.related ?? []).map(({ id }) => id),
  ]);
  const isDim = ({ trait }: DrawnStar) =>
    selected !== undefined && !bright.has(trait.id);
  const names = groups.map((group) => ({
    group,
    ...groupName(group, view, size),
  }));

  return (
    <>
      {groups.map((group) => {
        const { x, y } = toScreen(view, size, group.centre);
        return (
          <Circle
            cx={x}
            cy={y}
            key={group.id}
            r={groupRadius(group) * view.zoom}
          />
        );
      })}
      <Links byId={byId} selectedId={selected ? selectedId : ""} />
      {stars.map((star) => (
        <Star
          effect={
            isPaper || view.zoom > FAR
              ? answers[star.trait.id]?.effect
              : undefined
          }
          isDim={isDim(star)}
          isSelected={star === selected}
          key={star.trait.id}
          star={star}
        />
      ))}
      <Names
        bright={selected ? bright : new Set()}
        isDim={isDim}
        isPaper={isPaper}
        size={size}
        stars={stars}
        taken={names.map(({ box }) => box)}
        zoom={view.zoom}
      />
      {names.map(({ group, x, y }) => (
        <GroupName data-group={group.id} key={group.id} x={x} y={y}>
          {group.name}
        </GroupName>
      ))}
    </>
  );
}

/** Grows more slowly than the space around it, so zooming in makes room. */
function starRadius(score: number | undefined, zoom: number): number {
  if (!score) return 2 + 2 * Math.min(zoom, 1);
  return (2.2 + score * 2.1) * (0.62 + 1.5 * Math.min(zoom, 1.1));
}

function Links({
  byId,
  selectedId,
}: {
  byId: Map<string, DrawnStar>;
  selectedId: string;
}) {
  const links = [...byId.values()].flatMap((from) =>
    from.trait.related.flatMap(({ id, relation }) => {
      const to = byId.get(id);
      // Both ends list the link, so draw it from the first
      return to && from.trait.id < id ? { from, to, relation } : [];
    }),
  );
  return links.flatMap(({ from, to, relation }) => {
    const ids = [from.trait.id, to.trait.id];
    const isChosen = ids.includes(selectedId);
    const weakest = Math.min(from.score ?? 0, to.score ?? 0);
    if (selectedId ? !isChosen : weakest < LINK_FROM) return [];
    return (
      <Link
        data-chosen={isChosen}
        data-contrast={relation === "Contrasts with"}
        key={ids.join(" ")}
        strokeWidth={isChosen ? 2 : weakest - 2}
        x1={from.at.x}
        x2={to.at.x}
        y1={from.at.y}
        y2={to.at.y}
      />
    );
  });
}

// Four points, one unit from the middle
const STAR_PATH =
  "M0 -1L.255 -.255L1 0L.255 .255L0 1L-.255 .255L-1 0L-.255 -.255z";

function Star({
  star: { trait, score, radius, at },
  effect,
  isDim,
  isSelected,
}: {
  star: DrawnStar;
  effect?: MyMap["answers"][string]["effect"];
  isDim: boolean;
  isSelected: boolean;
}) {
  return (
    <g
      data-star={trait.id}
      opacity={isDim ? 0.22 : undefined}
      transform={`translate(${at.x} ${at.y})`}
    >
      {isSelected && <Ring r={radius + 7} />}
      {score ? (
        <Shape d={STAR_PATH} transform={`scale(${radius})`} />
      ) : (
        <Unlit data-scored={score === 0} r={radius} />
      )}
      {score !== undefined && (
        <EffectMark effect={effect} r={Math.min(7, 2.2 + radius * 0.24)} />
      )}
    </g>
  );
}

const LINE_HEIGHT = 15;

interface PlacedName {
  star: DrawnStar;
  lines: string[];
  x: number;
  y: number;
  box: Box;
}

function moveName(name: PlacedName, dx: number, dy: number): PlacedName {
  const { left, right, top, bottom } = name.box;
  return {
    ...name,
    x: name.x + dx,
    y: name.y + dy,
    box: {
      left: left + dx,
      right: right + dx,
      top: top + dy,
      bottom: bottom + dy,
    },
  };
}

/** Other places for a name that doesn't fit below its star, best first. */
const ELSEWHERE = [
  function above(name: PlacedName) {
    const reach = Math.max(name.star.radius, 5);
    return moveName(name, 0, name.star.at.y - reach - name.box.bottom);
  },
  function right(name: PlacedName) {
    const { box, star } = name;
    const middle = (box.top + box.bottom) / 2;
    return moveName(
      name,
      star.at.x + star.radius + 3 - box.left,
      star.at.y - middle,
    );
  },
  function left(name: PlacedName) {
    const { box, star } = name;
    const middle = (box.top + box.bottom) / 2;
    return moveName(
      name,
      star.at.x - star.radius - 3 - box.right,
      star.at.y - middle,
    );
  },
];

function Names({
  stars,
  bright,
  isDim,
  taken,
  size,
  zoom,
  isPaper,
}: {
  stars: DrawnStar[];
  bright: Set<string>;
  isDim: (star: DrawnStar) => boolean;
  taken: Parameters<typeof namesThatFit>[1];
  size: Size;
  zoom: number;
  isPaper: boolean;
}) {
  const isInside = ({ box }: { box: Box }) =>
    box.left >= 0 &&
    box.right <= size.width &&
    box.top >= 0 &&
    box.bottom <= size.height;
  const wanted = stars
    .filter(({ trait, score }) => {
      if (isPaper) return score !== undefined;
      return (
        bright.has(trait.id) ||
        zoom > 0.6 ||
        (bright.size === 0 && (zoom > FAR || (score ?? 0) >= LINK_FROM))
      );
    })
    .map((star) => {
      const lines = splitName(star.trait.name);
      const half = Math.max(...lines.map((line) => line.length)) * 3.8;
      const { x } = star.at;
      const y = star.at.y + Math.max(star.radius, 5) + 14;
      const bottom = y + 3 + (lines.length - 1) * LINE_HEIGHT;
      return {
        star,
        lines,
        x,
        y,
        box: { left: x - half, right: x + half, top: y - 12, bottom },
      };
    })
    .filter(isInside)
    .sort(
      (a, b) =>
        Number(bright.has(b.star.trait.id)) -
          Number(bright.has(a.star.trait.id)) ||
        (b.star.score ?? -1) - (a.star.score ?? -1),
    );
  const starBoxes = stars
    .filter(({ score }) => score)
    .map(({ at, radius }) => {
      const half = Math.max(radius * 0.4, 3);
      return {
        left: at.x - half,
        right: at.x + half,
        top: at.y - half,
        bottom: at.y + half,
      };
    });

  const used = [...taken, ...starBoxes];
  const placed: PlacedName[] = namesThatFit(wanted, used);
  // On screen, people can zoom in to make room instead
  for (const move of isPaper ? ELSEWHERE : []) {
    const done = new Set(placed.map(({ star }) => star));
    const rest = wanted
      .filter(({ star }) => !done.has(star))
      .map(move)
      .filter(isInside);
    placed.push(
      ...namesThatFit(rest, [...used, ...placed.map(({ box }) => box)]),
    );
  }

  return placed.map(({ star, lines, x, y }) => (
    <Name
      data-draft={star.trait.status === "draft"}
      key={star.trait.id}
      opacity={isDim(star) ? 0.4 : undefined}
      x={x}
      y={y}
    >
      {lines.map((line, i) => (
        <tspan dy={i * LINE_HEIGHT} key={line} x={x}>
          {line}
        </tspan>
      ))}
    </Name>
  ));
}

/** Dragging, pinching, scrolling, clicking and the keyboard. */
function useGestures({
  ref,
  groups,
  view,
  size,
  onView,
  onShowEverything,
  onGroup,
  onSelect,
}: SkyProps) {
  const pointersRef = useRef(new Map<number, Point>());
  const startRef = useRef<Point>({ x: 0, y: 0 });
  const movedRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const place = (event: { clientX: number; clientY: number }): Point => {
    const box = ref.current?.getBoundingClientRect();
    return {
      x: event.clientX - (box?.left ?? 0),
      y: event.clientY - (box?.top ?? 0),
    };
  };

  const onWheel = useEffectEvent((event: WheelEvent) => {
    event.preventDefault();
    const at = place(event);
    // Pinching a trackpad comes as small steps with ctrlKey, and some mice
    // count in lines
    const speed = event.deltaMode ? 0.04 : event.ctrlKey ? 0.01 : 0.0016;
    const factor = Math.exp(-event.deltaY * speed);
    onView((now, area) => zoomView(now, factor, area, at));
  });

  // React's own wheel listeners can't stop the page from scrolling
  useEffect(() => {
    const sky = ref.current;
    if (!sky) return;
    const listener = (event: WheelEvent) => onWheel(event);
    sky.addEventListener("wheel", listener, { passive: false });
    return () => sky.removeEventListener("wheel", listener);
  }, [ref]);

  /** The middle of the fingers, and how far apart they are. */
  const grip = () => {
    const [a, b = a] = pointersRef.current.values();
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      apart: Math.hypot(a.x - b.x, a.y - b.y),
    };
  };

  const click = (at: Point) => {
    if (!(view && size)) return;
    const named = groups.find((group) => {
      const { box } = groupName(group, view, size);
      return (
        at.x > box.left &&
        at.x < box.right &&
        at.y > box.top &&
        at.y < box.bottom
      );
    });
    if (named) return onGroup(named);
    const [nearest] = groups
      .flatMap(({ traits }) => traits)
      .map((trait) => {
        const star = toScreen(view, size, trait.place);
        return {
          id: trait.id,
          away: Math.hypot(star.x - at.x, star.y - at.y),
        };
      })
      .filter(({ away }) => away < REACH)
      .sort((a, b) => a.away - b.away);
    onSelect(nearest?.id ?? "");
  };

  const release = (event: PointerEvent) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size === 0) setIsDragging(false);
  };

  return {
    "data-dragging": isDragging,
    onPointerDown: (event: PointerEvent) => {
      const at = place(event);
      if (pointersRef.current.size === 0) {
        startRef.current = at;
        movedRef.current = false;
      }
      pointersRef.current.set(event.pointerId, at);
      // So that a drag carries on outside the sky
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove: (event: PointerEvent) => {
      if (!pointersRef.current.has(event.pointerId)) return;
      const at = place(event);
      const start = startRef.current;
      // A click is rarely perfectly still
      if (
        !movedRef.current &&
        pointersRef.current.size === 1 &&
        Math.hypot(at.x - start.x, at.y - start.y) < 6
      ) {
        return;
      }
      movedRef.current = true;
      setIsDragging(true);
      const before = grip();
      pointersRef.current.set(event.pointerId, at);
      const after = grip();
      onView((now, area) => {
        const dragged = dragView(now, after.x - before.x, after.y - before.y);
        return before.apart && after.apart
          ? zoomView(dragged, after.apart / before.apart, area, after)
          : dragged;
      });
    },
    onPointerUp: (event: PointerEvent) => {
      const wasDown = pointersRef.current.has(event.pointerId);
      release(event);
      if (wasDown && !movedRef.current) click(place(event));
    },
    onPointerCancel: release,
    onKeyDown: (event: KeyboardEvent) => {
      const step = 70;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => onView((now) => dragView(now, step, 0)),
        ArrowRight: () => onView((now) => dragView(now, -step, 0)),
        ArrowUp: () => onView((now) => dragView(now, 0, step)),
        ArrowDown: () => onView((now) => dragView(now, 0, -step)),
        "+": () => onView((now, area) => zoomView(now, 1.3, area)),
        "=": () => onView((now, area) => zoomView(now, 1.3, area)),
        "-": () => onView((now, area) => zoomView(now, 1 / 1.3, area)),
        "0": onShowEverything,
        Escape: () => onSelect(""),
      };
      // Leaves the browser's own shortcuts, such as Ctrl and plus, alone
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const action = actions[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    },
  };
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Canvas = styled.svg`
  display: block;
  width: 100%;
  height: 100%;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;

  &[data-dragging="true"] {
    cursor: grabbing;
  }

  &:focus-visible {
    outline: 3px solid var(--color-primary-500);
    outline-offset: -3px;
  }
`;

const Sheet = styled.svg`
  display: block;
  width: 100%;
  max-height: 78vh;
  color: var(--color-grey-900);
`;

const Circle = styled.circle`
  fill: light-dark(
    var(--color-primary-100),
    color-mix(in oklab, var(--color-primary-950) 55%, var(--color-grey-900))
  );
`;

const Link = styled.line`
  stroke: light-dark(var(--color-primary-600), var(--color-primary-400));
  stroke-opacity: 0.4;

  &[data-chosen="true"] {
    stroke-opacity: 0.8;
  }

  &[data-contrast="true"] {
    stroke-dasharray: 6 6;
  }
`;

const Shape = styled.path`
  fill: light-dark(var(--color-primary-600), var(--color-primary-400));
`;

const Unlit = styled.circle`
  fill: none;
  stroke: light-dark(var(--color-grey-500), var(--color-grey-400));
  stroke-dasharray: 2 2;

  &[data-scored="true"] {
    fill: light-dark(var(--color-grey-500), var(--color-grey-400));
    stroke: none;
  }
`;

const Ring = styled.circle`
  fill: none;
  stroke: currentcolor;
  stroke-width: 2;
`;

const Name = styled.text`
  fill: currentcolor;
  stroke: light-dark(var(--color-grey-100), var(--color-grey-900));
  stroke-width: 4px;
  stroke-linejoin: round;
  paint-order: stroke;
  text-anchor: middle;
  font-size: 13px;

  &[data-draft="true"] {
    font-style: italic;
  }
`;

const GroupName = styled(Name)`
  font-size: 15px;
  font-weight: 600;
  cursor: zoom-in;
`;
