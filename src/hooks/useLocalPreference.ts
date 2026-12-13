"use client";

import { useSyncExternalStore } from "react";

// Same-tab writes don't fire "storage", so tell this tab's listeners directly
const CHANGE_EVENT = "local-preference-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * A small setting kept in localStorage as a string, shared by every component
 * that reads the same key and kept in step across tabs. Before anything is
 * stored, and on the server, it reads as `fallback`.
 */
export function useLocalPreference(
  key: string,
  fallback: string,
): [string, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key) ?? fallback,
    () => fallback,
  );
  const setValue = (next: string) => {
    localStorage.setItem(key, next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };
  return [value, setValue];
}
