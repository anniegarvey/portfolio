"use client";

import { useEffect, useState } from "react";
import {
  applyBackupData,
  createBackupData,
} from "@/components/energy-planner/ImportExport/ImportExport.utils";
import {
  type DriveBackupFile,
  downloadBackup,
  findBackupFile,
  forgetDrive,
  hashBackup,
  loadDriveState,
  loadToken,
  preloadGoogleSignIn,
  requestToken,
  revokeToken,
  saveDriveState,
  uploadBackup,
} from "@/lib/energy-planner/driveBackup";

/** How often to back up while the planner stays open, if anything changed. */
export const AUTO_BACKUP_INTERVAL_MS = 5 * 60 * 1000;

export type DriveStatus = "loading" | "off" | "disconnected" | "connected";

let inFlight: Promise<string | null> | null = null;

/**
 * Uploads this device's data unless it matches the last upload.
 * Resolves to the new backup time, or null when nothing needed sending.
 */
function backUp(token: string, force = false): Promise<string | null> {
  inFlight ??= (async () => {
    try {
      const backup = await createBackupData();
      const hash = hashBackup(backup);
      const state = loadDriveState();
      if (!force && state.lastBackupHash === hash) return null;
      await uploadBackup(token, JSON.stringify(backup));
      const lastBackupAt = new Date().toISOString();
      saveDriveState({ connected: true, lastBackupAt, lastBackupHash: hash });
      return lastBackupAt;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";

/**
 * Backup of every app's data to the user's own Google Drive: connect,
 * automatic backup while connected, back up now, restore and disconnect.
 */
export function useDriveBackup() {
  const [clientId, setClientId] = useState<string | null>(null);
  const [status, setStatus] = useState<DriveStatus>("loading");
  const [lastBackupAt, setLastBackupAt] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** A backup in Drive waiting on the user to restore it, or not. */
  const [found, setFound] = useState<DriveBackupFile | null>(null);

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

  // While connected, back up on open, when the app is hidden and every few
  // minutes. Only with a live token: a new one needs a click (a popup).
  useEffect(() => {
    if (status !== "connected") return;
    const auto = () => {
      const token = loadToken();
      if (!token) return;
      backUp(token)
        .then((at) => at && setLastBackupAt(at))
        .catch(() => {});
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") auto();
    };
    auto();
    document.addEventListener("visibilitychange", onVisibility);
    const timer = setInterval(auto, AUTO_BACKUP_INTERVAL_MS);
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

  const token = async () => loadToken() ?? requestToken(clientId ?? "");

  const replaceWithThisDevice = async () => {
    const at = await backUp(await token(), true);
    setStatus("connected");
    setFound(null);
    if (at) setLastBackupAt(at);
  };

  const backUpNow = () => run(replaceWithThisDevice);

  const connect = () =>
    run(async () => {
      const existing = await findBackupFile(await token());
      if (existing) {
        // A new device must not overwrite a backup made elsewhere unasked.
        setFound(existing);
        return;
      }
      await replaceWithThisDevice();
    });

  const checkForRestore = () =>
    run(async () => {
      const existing = await findBackupFile(await token());
      if (!existing) throw new Error("There's no backup in your Drive yet.");
      setFound(existing);
    });

  const restore = () =>
    run(async () => {
      if (!found) return;
      const backup = await downloadBackup(await token(), found);
      await applyBackupData(backup);
      saveDriveState({
        connected: true,
        lastBackupAt: found.modifiedTime,
        lastBackupHash: hashBackup(backup),
      });
      window.location.reload();
    });

  const disconnect = () =>
    run(async () => {
      const live = loadToken();
      forgetDrive();
      setStatus("disconnected");
      setLastBackupAt(undefined);
      setFound(null);
      if (live) await revokeToken(live);
    });

  return {
    status,
    lastBackupAt,
    busy,
    error,
    found,
    connect,
    backUpNow,
    checkForRestore,
    restore,
    cancelRestore: () => setFound(null),
    disconnect,
  };
}
