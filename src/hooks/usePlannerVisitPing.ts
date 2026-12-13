"use client";

import { useEffect } from "react";
import { collectVisitPing } from "@/lib/energy-planner/visit";

// Once per page load, even if the planner remounts (for example in dev).
let sent = false;

/** Tells the server the planner was opened, for an anonymous visit count. */
export function usePlannerVisitPing() {
  useEffect(() => {
    if (sent) return;
    sent = true;
    fetch("/api/energy-planner/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(collectVisitPing()),
      keepalive: true,
    }).catch(() => {
      // Offline or blocked: the count just misses this visit.
    });
  }, []);
}
