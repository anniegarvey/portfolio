"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import {
  fitView,
  limitView,
  type Point,
  type Size,
  toScreen,
  type View,
} from "@/lib/neurodiversity/traitMap/constellation";

const TRAVEL_MS = 350;

/** Screens at least this wide have the panel for a trait on the right. */
const WIDE = 900;

/** About how tall the panel is with everything showing. */
const PANEL_HEIGHT = 530;

/** About where the panel for a trait starts, and the best place beside it. */
function roomBesidePanel({ width, height }: Size) {
  if (width >= WIDE) {
    const left = width - 460;
    return {
      left,
      top: height - PANEL_HEIGHT,
      middle: { x: left / 2, y: height / 2 },
    };
  }
  const top = Math.max(Math.min(144, height * 0.3), height - PANEL_HEIGHT);
  // Below the buttons at the top
  return { left: 0, top, middle: { x: width / 2, y: top * 0.62 } };
}

/** What part of the constellation is on screen, and how to change it. */
export function useSkyView(places: Point[], skyRef: RefObject<Element | null>) {
  const [size, setSize] = useState<Size | null>(null);
  // Null shows everything, whatever the size of the screen
  const [chosen, setChosen] = useState<View | null>(null);
  const frameRef = useRef(0);

  useEffect(() => {
    const sky = skyRef.current;
    if (!sky) return;
    const measure = () =>
      setSize({ width: sky.clientWidth, height: sky.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(sky);
    return () => observer.disconnect();
  }, [skyRef]);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const everything = size && fitView(places, size);
  const view = chosen ?? everything;

  /** Changes the view at once, as a finger or a mouse moves. */
  const change = (next: (view: View, size: Size) => View) => {
    cancelAnimationFrame(frameRef.current);
    if (!(size && everything)) return;
    setChosen((now) => limitView(next(now ?? everything, size), places, size));
  };

  /** Travels to a view, or jumps there for people who'd rather not see it. */
  const travel = (to: View, done?: () => void) => {
    cancelAnimationFrame(frameRef.current);
    if (
      !view ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setChosen(to);
      done?.();
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, now - start) / TRAVEL_MS);
      const eased = 1 - (1 - progress) ** 3;
      const between = (a: number, b: number) => a + (b - a) * eased;
      setChosen({
        centre: {
          x: between(view.centre.x, to.centre.x),
          y: between(view.centre.y, to.centre.y),
        },
        zoom: view.zoom * (to.zoom / view.zoom) ** eased,
      });
      if (progress < 1) frameRef.current = requestAnimationFrame(step);
      else done?.();
    };
    frameRef.current = requestAnimationFrame(step);
  };

  /** Brings one place clear of the panel, close enough to read around it. */
  const showClosely = ({ x, y }: Point) => {
    if (!(size && view)) return;
    const zoom = Math.max(view.zoom, 0.8);
    const { middle } = roomBesidePanel(size);
    travel({
      zoom,
      centre: {
        x: x + (size.width / 2 - middle.x) / zoom,
        y: y + (size.height / 2 - middle.y) / zoom,
      },
    });
  };

  return {
    size,
    view,
    change,
    /** Fits these places on the screen. */
    show: (some: Point[]) => size && travel(fitView(some, size)),
    showEverything: () =>
      everything && travel(everything, () => setChosen(null)),
    showClosely,
    /** Moves only if the panel would cover this place. */
    keepClear: (place: Point) => {
      if (!(size && view)) return;
      const { x, y } = toScreen(view, size, place);
      const { left, top } = roomBesidePanel(size);
      if (x > left && y > top) showClosely(place);
    },
  };
}
