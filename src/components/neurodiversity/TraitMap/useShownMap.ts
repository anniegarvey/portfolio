"use client";

import { useMyMap } from "./useMyMap";
import { useSharedMap } from "./useSharedMap";

/** The map to draw: one from a share link, or else the visitor's own. */
export function useShownMap() {
  const { map } = useMyMap();
  const { isShared, sharedMap } = useSharedMap();
  return isShared ? sharedMap : map;
}
