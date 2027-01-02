"use client";

import { useSyncExternalStore } from "react";
import {
  decodeMyMap,
  encodeMyMap,
  type MyMap,
} from "@/lib/neurodiversity/traitMap/myMap";

const PREFIX = "#map=";

/** A link with every answer after the #, which browsers don't send to the site. */
export function shareLink(map: MyMap): string {
  const { origin } = window.location;
  return `${origin}/neurodiversity/trait-map${PREFIX}${encodeMyMap(map)}`;
}

let hash = "";

/** Following a source's number changes the address, but keeps the shared map. */
function readHash() {
  const now = window.location.hash;
  if (now.startsWith(PREFIX)) hash = now;
  else if (!now) hash = "";
  return hash;
}

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
  };
}

/** The map in the page's address, if someone opened a share link. */
export function useSharedMap() {
  const shared = useSyncExternalStore(subscribe, readHash, () => "");
  return {
    isShared: shared !== "",
    /** Null when there isn't one, or it can't be read. */
    sharedMap: shared ? decodeMyMap(shared.slice(PREFIX.length)) : null,
    /** To add to a link to another view, so that it shows the same map. */
    sharedHash: shared,
    /** Goes back to the visitor's own map. */
    leave: () => {
      window.history.replaceState(null, "", window.location.pathname);
      window.dispatchEvent(new Event("hashchange"));
    },
  };
}
