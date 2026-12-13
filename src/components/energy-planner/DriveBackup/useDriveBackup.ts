"use client";

import { useEffect, useState } from "react";
import {
  applyBackupData,
  createBackupData,
  type EnergyPlannerExportData,
} from "@/components/energy-planner/ImportExport/ImportExport.utils";
import {
  downloadBackup,
  findBackupFile,
  forgetDrive,
  hashBackup,
  loadDriveState,
  loadSyncBase,
  loadToken,
  preloadGoogleSignIn,
  requestToken,
  revokeToken,
  saveDriveState,
  saveSyncBase,
  uploadBackup,
} from "@/lib/energy-planner/driveBackup";
import { mergeBackups } from "@/lib/energy-planner/mergeBackups";

/** How often to sync while the planner stays open, if anything changed. */
export const AUTO_SYNC_INTERVAL_MS = 5 * 60 * 1000;

export type DriveStatus = "loading" | "off" | "disconnected" | "connected";

interface SyncResult {
  /** When this device and Drive were brought into line, or null if they already were. */
  at: string | null;
  /** Whether this device's data changed, so the page must reload to show it. */
  pulled: boolean;
}

let inFlight: Promise<SyncResult> | null = null;

/** Records that this device and Drive now both hold `backup`. */
async function markInStep(
  backup: EnergyPlannerExportData,
  remoteModifiedTime: string,
): Promise<string> {
  const at = new Date().toISOString();
  await saveSyncBase(backup);
  saveDriveState({
    connected: true,
    lastBackupAt: at,
    lastBackupHash: hashBackup(backup),
    remoteModifiedTime,
  });
  return at;
}

/**
 * Brings this device and Drive into line: merges in another device's
 * changes when the Drive copy has moved on, then uploads the result unless
 * Drive already has it. With `pull` off, it only uploads, and leaves the
 * other device's changes for a moment when reloading the page is safe.
 */
async function runSync(token: string, pull: boolean): Promise<SyncResult> {
  const local = await createBackupData();
  const state = loadDriveState();
  const file = await findBackupFile(token);
  let next = local;
  let pulled = false;

  if (file && file.modifiedTime !== state.remoteModifiedTime) {
    if (!pull) return { at: null, pulled: false };
    const remote = await downloadBackup(token, file);
    next = mergeBackups(await loadSyncBase(), local, remote);
    if (hashBackup(next) !== hashBackup(local)) {
      await applyBackupData(next);
      pulled = true;
    }
    if (hashBackup(next) === hashBackup(remote)) {
      // Drive already has the merged data: nothing to send.
      return { at: await markInStep(next, file.modifiedTime), pulled };
    }
  } else if (file && state.lastBackupHash === hashBackup(local)) {
    return { at: null, pulled: false };
  }

  const uploaded = await uploadBackup(token, JSON.stringify(next), file);
  return { at: await markInStep(next, uploaded.modifiedTime), pulled };
}

/** One sync at a time: a second caller shares the one already running. */
function sync(token: string, pull: boolean): Promise<SyncResult> {
  inFlight ??= runSync(token, pull).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/** Set when a sync changed this device's data while the app was hidden. */
let reloadWhenVisible = false;

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";

/**
 * Two-way sync of every app's data through the user's own Google Drive:
 * connect, automatic sync while connected, sync now and disconnect.
 */
export function useDriveBackup() {
  const [clientId, setClientId] = useState<string | null>(null);
  const [status, setStatus] = useState<DriveStatus>("loading");
  const [lastBackupAt, setLastBackupAt] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/backup/config")
      .then((response) => response.json())
      .then((config: { enabled: boolean; clientId?: string }) => {
        if (!(config.enabled && config.clientId)) {
          setStatus("off");
          return;
        }
        const state = loadDriveState();
        // Loaded ahead, so a click can open Google's popup straight away.
        preloadGoogleSignIn().catch(() => {});
        setClientId(config.clientId);
        setLastBackupAt(state.lastBackupAt);
        setStatus(state.connected ? "connected" : "disconnected");
      })
      .catch(() => setStatus("off"));
  }, []);

  // While connected, sync on open, on coming back to the app, when it is
  // hidden and every few minutes. Only with a live token: a new one needs a
  // click (a popup). Another device's changes are pulled in only when a
  // reload is safe (on open, on coming back, or while hidden), never in the
  // middle of using the planner.
  useEffect(() => {
    if (status !== "connected") return;
    const auto = (pull: boolean) => {
      const token = loadToken();
      if (!token) return;
      sync(token, pull)
        .then(({ at, pulled }) => {
          if (at) setLastBackupAt(at);
          if (!pulled) return;
          if (document.visibilityState === "hidden") reloadWhenVisible = true;
          else window.location.reload();
        })
        .catch(() => {});
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        auto(true);
      } else if (reloadWhenVisible) {
        reloadWhenVisible = false;
        window.location.reload();
      } else {
        auto(true);
      }
    };
    auto(true);
    document.addEventListener("visibilitychange", onVisibility);
    const timer = setInterval(() => auto(false), AUTO_SYNC_INTERVAL_MS);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(timer);
    };
  }, [status]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  /** Connect, or sync now: both may need Google's popup for a fresh token. */
  const syncNow = () =>
    run(async () => {
      const token = loadToken() ?? (await requestToken(clientId ?? ""));
      const { at, pulled } = await sync(token, true);
      setStatus("connected");
      if (at) setLastBackupAt(at);
      if (pulled) window.location.reload();
    });

  const disconnect = () =>
    run(async () => {
      const live = loadToken();
      await forgetDrive();
      setStatus("disconnected");
      setLastBackupAt(undefined);
      if (live) await revokeToken(live);
    });

  return {
    status,
    lastBackupAt,
    busy,
    error,
    connect: syncNow,
    syncNow,
    disconnect,
  };
}
