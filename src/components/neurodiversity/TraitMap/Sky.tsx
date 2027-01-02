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
/** Zoomed out further than this, the names of groups go on two lines. */
const CLOSE = 0.22;
/** How near to a star a click or a tap has to be, in pixels. */
const REACH = 26;
/** Nearer than this, it's the star that's meant and not a name beside it. */
const ON_STAR = 10;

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
  const layout =
    view && size && layOut({ groups, answers, selectedId, view, size });
  const { over, gestures } = useGestures(props, layout);

  return (
    <Canvas
      aria-label="Your constellation. Arrow keys move it, plus and minus zoom, and 0 shows everything. Outside fullscreen, there’s a menu to find a trait."
      // Arrow keys are for moving, not for reading what's inside
      role="application"
      tabIndex={0}
      {...gestures}
      ref={ref}
    >
      {layout && (
        <Drawing
          answers={answers}
          groups={groups}
          layout={layout}
          overId={over?.trait?.id}
          size={size}
          view={view}
        />
      )}
    </Canvas>
  );
}

/** A sheet of paper, in units that make the names about 7pt on A4. */
const PAPER: Size = { width: 1000, height: 1040 };

/**
 * All of the constellation, naming every score as paper can't zoom in. Stars
 * with no room for a name get a number, with the name in a list below.
 */
export function PaperSky({
  groups,
  answers,
}: Pick<SkyProps, "groups" | "answers">) {
  const view = fitView(groups.flatMap(groupCorners), PAPER);
  const layout = layOut({
    groups,
    answers,
    selectedId: "",
    view,
    size: PAPER,
    isPaper: true,
  });
  return (
    <>
      <Sheet
        aria-label="Your constellation"
        role="img"
        viewBox={`0 0 ${PAPER.width} ${PAPER.height}`}
      >
        <Drawing
          answers={answers}
          groups={groups}
          isPaper
          layout={layout}
          size={PAPER}
          view={view}
        />
      </Sheet>
      {layout.numbered.length > 0 && (
        <ul aria-label="Numbered stars">
          {layout.numbered.map(({ trait }, i) => (
            <li key={trait.id}>
              <b>{i + 1}</b> {trait.name}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Where a group's name goes: on its circle, but kept on screen. */
function groupName(group: ConstellationGroup, view: View, size: Size) {
  const at = toScreen(view, size, group.centre);
  const radius = groupRadius(group) * view.zoom;
  // On a phone, neighbouring circles are closer than their names are long
  const lines = view.zoom < CLOSE ? splitName(group.name) : [group.name];
  const half = Math.max(...lines.map((line) => line.length)) * 4.4;
  const above = (lines.length - 1) * LINE_HEIGHT;
  const near = at.x > -40 && at.x < size.width + 40;
  const x = near
    ? Math.max(half + 4, Math.min(size.width - half - 4, at.x))
    : at.x;
  const y = Math.max(
    at.y - radius + 4 - above,
    Math.min(20, at.y + radius - 20 - above),
  );
  return {
    lines,
    x,
    y,
    box: {
      left: x - half,
      right: x + half,
      top: y - 15,
      bottom: y + above + 6,
    },
  };
}

type Layout = ReturnType<typeof layOut>;

/** Works out where every star and name goes. */
function layOut({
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
  const stars: DrawnStar[] = groups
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
  const selected = stars.find(({ trait }) => trait.id === selectedId);
  const bright = new Set(
    selected && [selectedId, ...selected.trait.related.map(({ id }) => id)],
  );
  const groupNames = groups.map((group) => ({
    group,
    ...groupName(group, view, size),
  }));
  return {
    stars,
    selected,
    bright,
    groupNames,
    ...placeNames({
      stars,
      bright,
      taken: groupNames.map(({ box }) => box),
      size,
      zoom: view.zoom,
      isPaper,
    }),
  };
}

function Drawing({
  groups,
  answers,
  layout: { stars, selected, bright, groupNames, names },
  view,
  size,
  overId,
  isPaper = false,
}: Pick<SkyProps, "groups" | "answers"> & {
  layout: Layout;
  view: View;
  size: Size;
  /** The trait the mouse would choose. */
  overId?: string;
  isPaper?: boolean;
}) {
  const isDim = ({ trait }: DrawnStar) =>
    selected !== undefined && !bright.has(trait.id);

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
      <Links selectedId={selected?.trait.id ?? ""} stars={stars} />
      {stars.map((star) => (
        <Star
          effect={
            isPaper || view.zoom > FAR
              ? answers[star.trait.id]?.effect
              : undefined
          }
          isDim={isDim(star)}
          isOver={star.trait.id === overId}
          isSelected={star === selected}
          key={star.trait.id}
          star={star}
        />
      ))}
      {names.map(({ star, lines, x, y }) => (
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
      ))}
      {groupNames.map(({ group, lines, x, y }) => (
        <GroupName data-group={group.id} key={group.id} x={x} y={y}>
          {lines.map((line, i) => (
            <tspan dy={i * LINE_HEIGHT} key={line} x={x}>
              {line}
            </tspan>
          ))}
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
  stars,
  selectedId,
}: {
  stars: DrawnStar[];
  selectedId: string;
}) {
  const byId = new Map(stars.map((star) => [star.trait.id, star]));
  const links = stars.flatMap((from) =>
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
  isOver,
  isSelected,
}: {
  star: DrawnStar;
  effect?: MyMap["answers"][string]["effect"];
  isDim: boolean;
  isOver: boolean;
  isSelected: boolean;
}) {
  return (
    <g
      data-star={trait.id}
      opacity={isDim && !isOver ? 0.22 : undefined}
      transform={`translate(${at.x} ${at.y})`}
    >
      {(isSelected || isOver) && (
        <Ring data-over={!isSelected} r={radius + 7} />
      )}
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
const ELSEWHERE: ((name: PlacedName) => PlacedName)[] = [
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

/** Just off to a corner, for numbers, which can be that close to a star. */
const CORNERS = ELSEWHERE.slice(1).flatMap((beside) =>
  [-8, 8].map((dy) => (name: PlacedName) => moveName(beside(name), 0, dy)),
);

/** Under its star, to start with. */
function nameBelow(star: DrawnStar, lines: string[]): PlacedName {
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
}

function placeNames({
  stars,
  bright,
  taken,
  size,
  zoom,
  isPaper,
}: {
  stars: DrawnStar[];
  bright: Set<string>;
  taken: Box[];
  size: Size;
  zoom: number;
  isPaper: boolean;
}): { names: PlacedName[]; numbered: DrawnStar[] } {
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
    .map((star) => nameBelow(star, splitName(star.trait.name)))
    .sort(
      (a, b) =>
        Number(bright.has(b.star.trait.id)) -
          Number(bright.has(a.star.trait.id)) ||
        (b.star.score ?? -1) - (a.star.score ?? -1),
    );
  const starBoxes = stars
    // Paper can't zoom in to uncover the small dots of a zero
    .filter(({ score }) => score || (isPaper && score === 0))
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
  const fit = (names: PlacedName[]) =>
    namesThatFit(names.filter(isInside), used);
  if (!isPaper) return { names: fit(wanted), numbered: [] };

  // On screen, people can zoom in to make room instead
  const placed: PlacedName[] = [];
  const missing = (names: PlacedName[]) =>
    names.filter(({ star }) => !placed.some((name) => name.star === star));
  const placeAround = (names: PlacedName[], moves: typeof ELSEWHERE) => {
    for (const move of [(name: PlacedName) => name, ...moves]) {
      const fitted = fit(missing(names).map(move));
      placed.push(...fitted);
      used.push(...fitted.map(({ box }) => box));
    }
  };
  placeAround(wanted, ELSEWHERE);

  const unnamed = new Set(missing(wanted).map(({ star }) => star));
  const numbered = stars.filter((star) => unnamed.has(star));
  const numbers = numbered.map((star, i) => {
    const name = nameBelow(star, [`${i + 1}`]);
    // Digits are shorter than letters, so they fit in smaller gaps
    return { ...name, box: { ...name.box, top: name.y - 10, bottom: name.y } };
  });
  placeAround(numbers, [...ELSEWHERE, ...CORNERS]);
  // Every number has to be on the paper, even where it's crowded
  placed.push(...missing(numbers));
  return { names: placed, numbered };
}

interface Target {
  group?: ConstellationGroup;
  trait?: ConstellationTrait;
}

const isInBox = ({ x, y }: Point, { left, right, top, bottom }: Box) =>
  x > left && x < right && y > top && y < bottom;

/** What a click here would choose: a circle's name, a star or its name. */
function targetAt(at: Point, layout: Layout | null): Target | null {
  if (!layout) return null;
  const group = layout.groupNames.find(({ box }) => isInBox(at, box));
  if (group) return { group: group.group };
  const [nearest] = layout.stars
    .map((star) => ({
      trait: star.trait,
      away: Math.hypot(star.at.x - at.x, star.at.y - at.y),
    }))
    .filter(({ away }) => away < REACH)
    .sort((a, b) => a.away - b.away);
  // A name can be nearer to another star than to its own
  const name = layout.names.find(({ box }) => isInBox(at, box));
  if (name && !(nearest?.away < ON_STAR)) return { trait: name.star.trait };
  return nearest ? { trait: nearest.trait } : null;
}

/** Dragging, pinching, scrolling, clicking and the keyboard. */
function useGestures(
  { ref, onView, onShowEverything, onGroup, onSelect }: SkyProps,
  layout: Layout | null,
) {
  const pointersRef = useRef(new Map<number, Point>());
  const startRef = useRef<Point>({ x: 0, y: 0 });
  const movedRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [over, setOver] = useState<Target | null>(null);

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
    const target = targetAt(at, layout);
    if (target?.group) onGroup(target.group);
    else onSelect(target?.trait?.id ?? "");
  };

  const release = (event: PointerEvent) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size === 0) setIsDragging(false);
  };

  const gestures = {
    "data-dragging": isDragging,
    "data-over": over && (over.group ? "group" : "trait"),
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
      const at = place(event);
      if (!pointersRef.current.has(event.pointerId)) {
        const target = targetAt(at, layout);
        const isSame =
          target?.group === over?.group && target?.trait === over?.trait;
        if (!isSame) setOver(target);
        return;
      }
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
    onPointerLeave: () => setOver(null),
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
  return { over, gestures };
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Canvas = styled.svg`
  display: block;
  width: 100%;
  height: 100%;
  color: var(--ink);
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;

  &[data-over="trait"] {
    cursor: pointer;
  }

  &[data-over="group"] {
    cursor: zoom-in;
  }

  &[data-dragging="true"] {
    cursor: grabbing;
  }

  &:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -3px;
  }
`;

const Sheet = styled.svg`
  display: block;
  width: 100%;
  max-height: 78vh;
  color: var(--color-grey-900); /* theme-static */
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

  &[data-over="true"] {
    stroke-opacity: 0.6;
    stroke-width: 1.5;
  }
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
`;
