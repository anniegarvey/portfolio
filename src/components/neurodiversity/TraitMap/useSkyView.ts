"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import {
  fitView,
  limitView,
  type Point,
  type Size,
  type View,
} from "@/lib/neurodiversity/traitMap/constellation";

const TRAVEL_MS = 350;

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

  return {
    size,
    view,
    change,
    /** Fits these places on the screen. */
    show: (some: Point[]) => size && travel(fitView(some, size)),
    showEverything: () =>
      everything && travel(everything, () => setChosen(null)),
    /** Brings one place near the middle, close enough to read around it. */
    showClosely: ({ x, y }: Point) => {
      if (!(size && view)) return;
      const zoom = Math.max(view.zoom, 0.8);
      // A little above the middle, clear of the panel at the bottom
      travel({ zoom, centre: { x, y: y + (size.height * 0.14) / zoom } });
    },
  };
}
