"use client";

import { useSyncExternalStore } from "react";
import {
  DRIVE_CHANGE_EVENT,
  isDriveSyncPaused,
} from "@/lib/energy-planner/driveBackup";

/** Google's permission runs out quietly, so look for that this often. */
const CHECK_INTERVAL_MS = 30_000;

function subscribe(onChange: () => void) {
  window.addEventListener(DRIVE_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  document.addEventListener("visibilitychange", onChange);
  const timer = setInterval(onChange, CHECK_INTERVAL_MS);
  return () => {
    window.removeEventListener(DRIVE_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
    document.removeEventListener("visibilitychange", onChange);
    clearInterval(timer);
  };
}

/** Whether Drive sync is waiting for "Sync now", kept up to date. */
export function useDriveSyncPaused(): boolean {
  return useSyncExternalStore(subscribe, isDriveSyncPaused, () => false);
}
