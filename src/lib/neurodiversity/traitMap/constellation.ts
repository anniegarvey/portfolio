import { type RelatedTrait, relatedTraits } from "./explore";
import type { TraitMap } from "./load";
import { type ScorableTrait, scorableTraits } from "./myMap";

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** What part of the constellation is on screen. */
export interface View {
  /** The place in the middle of the screen. */
  centre: Point;
  /** Pixels on screen for each unit of the constellation. */
  zoom: number;
}

export interface ConstellationTrait extends ScorableTrait {
  place: Point;
  related: Pick<RelatedTrait, "id" | "relation">[];
}

export interface ConstellationGroup {
  id: string;
  name: string;
  centre: Point;
  traits: ConstellationTrait[];
}

// Changing any of these moves every star, so people would lose their bearings
const SEATS = 7;
const RING_RADIUS = 920;
const STAR_SPACING = 74;
const GOLDEN_ANGLE = 2.39996;
const WOBBLE = 26;

/** Seats go round in a ring. Related experiences have none and go inside it. */
function seatCentre(seat: number | undefined): Point {
  if (seat === undefined) return { x: 0, y: 0 };
  const angle = -Math.PI / 2 + (seat * 2 * Math.PI) / SEATS;
  return {
    x: Math.round(RING_RADIUS * Math.cos(angle)),
    y: Math.round(RING_RADIUS * Math.sin(angle)),
  };
}

/** A number from -0.5 to 0.5 that looks random, but is always the same. */
function wobble(seed: number): number {
  const value = Math.sin(seed) * 43758.5453;
  return value - Math.floor(value) - 0.5;
}

/**
 * Stars spiral out from the middle of their circle. That leaves room for more
 * around the edge, without moving the ones already there.
 */
export function starPlace(star: number, seat?: number): Point {
  const centre = seatCentre(seat);
  const turn = (star - 1) * GOLDEN_ANGLE + (seat ?? SEATS);
  const distance = STAR_SPACING * Math.sqrt(star - 0.65);
  const seed = star * 12.9898 + (seat ?? SEATS) * 78.233;
  return {
    x: Math.round(centre.x + distance * Math.cos(turn) + WOBBLE * wobble(seed)),
    y: Math.round(
      centre.y + distance * Math.sin(turn) + WOBBLE * wobble(seed + 1),
    ),
  };
}

/** Everything a visitor can score, with its place and what it's related to. */
export function constellation(map: TraitMap): ConstellationGroup[] {
  return scorableTraits(map).map(({ id, name, traits }) => {
    const seat = map.domains.find((domain) => domain.id === id)?.seat;
    return {
      id,
      name,
      centre: seatCentre(seat),
      traits: traits.map((trait) => ({
        ...trait,
        // The data check makes sure that everything scored has a star
        place: starPlace(
          map.traits.find((item) => item.id === trait.id)?.star ?? 1,
          seat,
        ),
        related: relatedTraits(map, trait.id).map(({ id, relation }) => ({
          id,
          relation,
        })),
      })),
    };
  });
}

/** How far a group's circle reaches, for the traits it has so far. */
export function groupRadius({ centre, traits }: ConstellationGroup): number {
  return (
    62 +
    Math.max(
      ...traits.map(({ place }) =>
        Math.hypot(place.x - centre.x, place.y - centre.y),
      ),
    )
  );
}

/** Two corners of the square around a group's circle. */
export function groupCorners(group: ConstellationGroup): Point[] {
  const { x, y } = group.centre;
  const radius = groupRadius(group);
  return [
    { x: x - radius, y: y - radius },
    { x: x + radius, y: y + radius },
  ];
}

export const MAX_ZOOM = 2.5;
const EDGE = 20;
/** Leaves room for the names above the top circles. */
const NAME_ROOM = 60;

function bounds(places: Point[]) {
  const xs = places.map(({ x }) => x);
  const ys = places.map(({ y }) => y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}

/** The view that just fits these places on the screen. */
export function fitView(places: Point[], { width, height }: Size): View {
  if (places.length === 0) return { centre: { x: 0, y: 0 }, zoom: 1 };
  const { left, right, top, bottom } = bounds(places);
  const zoom = Math.min(
    width / (right - left + 2 * EDGE),
    Math.max(height - NAME_ROOM, 1) / (bottom - top + 2 * EDGE),
    1.5,
  );
  return {
    centre: { x: (left + right) / 2, y: (top + bottom) / 2 - 6 / zoom },
    zoom,
  };
}

/** Keeps some of the constellation on screen, at a size that's any use. */
export function limitView(view: View, places: Point[], size: Size): View {
  if (places.length === 0) return view;
  const { left, right, top, bottom } = bounds(places);
  const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(max, value));
  return {
    centre: {
      x: clamp(view.centre.x, left, right),
      y: clamp(view.centre.y, top, bottom),
    },
    zoom: clamp(view.zoom, fitView(places, size).zoom * 0.8, MAX_ZOOM),
  };
}

export function toScreen({ centre, zoom }: View, size: Size, place: Point) {
  return {
    x: (place.x - centre.x) * zoom + size.width / 2,
    y: (place.y - centre.y) * zoom + size.height / 2,
  };
}

/** Moves the view by a distance on screen, as if dragging the sky. */
export function dragView(view: View, dx: number, dy: number): View {
  return {
    ...view,
    centre: {
      x: view.centre.x - dx / view.zoom,
      y: view.centre.y - dy / view.zoom,
    },
  };
}

/** Zooms while keeping what's under one point of the screen where it is. */
export function zoomView(
  view: View,
  factor: number,
  size: Size,
  at: Point = { x: size.width / 2, y: size.height / 2 },
): View {
  const from = { x: at.x - size.width / 2, y: at.y - size.height / 2 };
  const zoom = view.zoom * factor;
  return {
    zoom,
    centre: {
      x: view.centre.x + from.x / view.zoom - from.x / zoom,
      y: view.centre.y + from.y / view.zoom - from.y / zoom,
    },
  };
}

/** Splits a long name into two lines of similar length. */
export function splitName(name: string): string[] {
  const words = name.split(" ");
  if (name.length < 16 || words.length === 1) return [name];
  return words
    .slice(1)
    .map((_, i) => [
      words.slice(0, i + 1).join(" "),
      words.slice(i + 1).join(" "),
    ])
    .reduce((best, next) =>
      Math.max(...next.map((line) => line.length)) <
      Math.max(...best.map((line) => line.length))
        ? next
        : best,
    );
}

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function overlaps(a: Box, b: Box): boolean {
  return (
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
  );
}

/** Picks the names that fit without covering `taken` or each other, in order. */
export function namesThatFit<T extends { box: Box }>(
  names: T[],
  taken: Box[],
): T[] {
  const used = [...taken];
  return names.filter(({ box }) => {
    if (used.some((other) => overlaps(box, other))) return false;
    used.push(box);
    return true;
  });
}
