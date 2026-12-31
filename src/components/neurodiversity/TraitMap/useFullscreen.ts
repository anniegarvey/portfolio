"use client";

import { type RefObject, useEffect, useState } from "react";

/**
 * Whether an element should fill the screen, and a way to change it. Asks the
 * browser to get its own bars out of the way too, which iPhones don't allow,
 * so the element's styles have to do the rest.
 */
export function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const [isFull, setIsFull] = useState(false);

  // People can also leave with Escape or a gesture
  useEffect(() => {
    const onChange = () => setIsFull(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggle = () => {
    setIsFull(!isFull);
    if (!isFull) ref.current?.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
  };

  return [isFull, toggle] as const;
}
