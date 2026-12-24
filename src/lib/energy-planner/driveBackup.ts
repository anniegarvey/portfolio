import { createStore, del, get, set } from "idb-keyval";
import type { EnergyPlannerExportData } from "@/components/energy-planner/ImportExport/ImportExport.utils";

/**
 * Backup and sync through a hidden app folder in the user's own Google
 * Drive. Only this app can see the folder, and the data goes straight from
 * the browser to Google, never through our server.
 */

const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const GIS_SRC = "https://accounts.google.com/gsi/client";
const FILE_NAME = "portfolio-backup.json";
const FILES_URL = "https://www.googleapis.com/drive/v3/files";
const UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files";

const STATE_KEY = "drive-backup";
const TOKEN_KEY = "drive-backup-token";
/** Fired on this page when the connection or its token changes. */
export const DRIVE_CHANGE_EVENT = "drive-backup-change";
const announceChange = () =>
  window.dispatchEvent(new Event(DRIVE_CHANGE_EVENT));
/** Treat a token as expired this long before Google does. */
const TOKEN_MARGIN_MS = 60_000;

export interface DriveBackupState {
  connected: boolean;
  /** ISO time of the last successful backup from this device. */
  lastBackupAt?: string;
  /** Fingerprint of the data last uploaded, so it isn't sent again unchanged. */
  lastBackupHash?: string;
  /** When the Drive copy last matched this device, to spot other devices' changes. */
  remoteModifiedTime?: string;
}

export interface DriveBackupFile {
  id: string;
  modifiedTime: string;
}

// === Local state ===

export function loadDriveState(): DriveBackupState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    return raw ? (JSON.parse(raw) as DriveBackupState) : { connected: false };
  } catch {
    return { connected: false };
  }
}

export function saveDriveState(state: DriveBackupState): void {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
  announceChange();
}

/** The saved access token, or null once it has (nearly) expired. */
export function loadToken(now = Date.now()): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const { token, expiresAt } = JSON.parse(raw) as {
      token: string;
      expiresAt: number;
    };
    return expiresAt - TOKEN_MARGIN_MS > now ? token : null;
  } catch {
    return null;
  }
}

/**
 * Whether Drive is connected but Google's permission has run out, so nothing
 * syncs until "Sync now" asks for it again.
 */
export function isDriveSyncPaused(): boolean {
  return loadDriveState().connected && loadToken() === null;
}

function saveToken(token: string, expiresInSeconds: number): void {
  localStorage.setItem(
    TOKEN_KEY,
    JSON.stringify({ token, expiresAt: Date.now() + expiresInSeconds * 1000 }),
  );
  announceChange();
}

export function forgetDrive(): Promise<void> {
  localStorage.removeItem(STATE_KEY);
  localStorage.removeItem(TOKEN_KEY);
  announceChange();
  return del(BASE_KEY, baseStore());
}

// The backup this device and Drive last agreed on: the base that a sync
// merges both sides' changes against. Kept in IndexedDB, as it can be large.
const BASE_KEY = "base";
let store: ReturnType<typeof createStore> | null = null;
const baseStore = () => {
  store ??= createStore("drive-sync", "data");
  return store;
};

export function loadSyncBase(): Promise<EnergyPlannerExportData | undefined> {
  return get(BASE_KEY, baseStore());
}

export function saveSyncBase(backup: EnergyPlannerExportData): Promise<void> {
  return set(BASE_KEY, backup, baseStore());
}

/** A short fingerprint of a backup's data, ignoring when it was made and field order. */
export function hashBackup(backup: EnergyPlannerExportData): string {
  // Keys sorted, so a merge that only reorders fields reads as unchanged.
  const text = JSON.stringify(backup.data, (_key, value) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : value,
  );
  let hash = 5381;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 33) ^ text.charCodeAt(i);
  }
  return `${text.length}:${(hash >>> 0).toString(36)}`;
}

// === Sign-in (Google Identity Services) ===

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
}

interface GoogleAccounts {
  oauth2: {
    initTokenClient(config: {
      client_id: string;
      scope: string;
      callback: (response: TokenResponse) => void;
      error_callback?: (error: { type: string }) => void;
    }): { requestAccessToken(): void };
    revoke(token: string, done?: () => void): void;
  };
}

declare global {
  interface Window {
    google?: { accounts: GoogleAccounts };
  }
}

let gisLoading: Promise<GoogleAccounts> | null = null;

/** Loads Google's sign-in script once. */

export function preloadGoogleSignIn(): Promise<GoogleAccounts> {
  gisLoading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () =>
      window.google
        ? resolve(window.google.accounts)
        : reject(new Error("Google sign-in didn't load."));
    script.onerror = () => {
      gisLoading = null;
      reject(new Error("Couldn't reach Google. Are you online?"));
    };
    document.head.appendChild(script);
  });
  return gisLoading;
}

/**
 * Asks Google for an access token. Opens a popup, so call it from a click.
 * Browser apps get no refresh token, so this runs again after about an hour.
 */
export async function requestToken(clientId: string): Promise<string> {
  const accounts = await preloadGoogleSignIn();
  return new Promise((resolve, reject) => {
    const client = accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (response) => {
        if (response.access_token) {
          saveToken(response.access_token, response.expires_in ?? 3600);
          resolve(response.access_token);
        } else {
          reject(new Error("Google didn't give access to Drive."));
        }
      },
      error_callback: () =>
        reject(new Error("Google sign-in was closed before it finished.")),
    });
    client.requestAccessToken();
  });
}

export async function revokeToken(token: string): Promise<void> {
  const accounts = await preloadGoogleSignIn();
  accounts.oauth2.revoke(token);
}

// === Drive files ===

async function drive(url: string, token: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: { ...init?.headers, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(`Google Drive answered ${response.status}.`);
  }
  return response;
}

export async function findBackupFile(
  token: string,
): Promise<DriveBackupFile | null> {
  const params = new URLSearchParams({
    spaces: "appDataFolder",
    q: `name = '${FILE_NAME}'`,
    fields: "files(id, modifiedTime)",
  });
  const response = await drive(`${FILES_URL}?${params}`, token);
  const { files } = (await response.json()) as { files: DriveBackupFile[] };
  return files[0] ?? null;
}

/**
 * Replaces the backup in Drive (the `existing` file), or creates it on
 * first use. Resolves to the file as Drive now has it.
 */
export async function uploadBackup(
  token: string,
  json: string,
  existing: DriveBackupFile | null,
): Promise<DriveBackupFile> {
  const fields = "fields=id,modifiedTime";
  if (existing) {
    const response = await drive(
      `${UPLOAD_URL}/${existing.id}?uploadType=media&${fields}`,
      token,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: json,
      },
    );
    return (await response.json()) as DriveBackupFile;
  }
  const body = new FormData();
  body.append(
    "metadata",
    new Blob(
      [JSON.stringify({ name: FILE_NAME, parents: ["appDataFolder"] })],
      { type: "application/json" },
    ),
  );
  body.append("file", new Blob([json], { type: "application/json" }));
  const response = await drive(
    `${UPLOAD_URL}?uploadType=multipart&${fields}`,
    token,
    { method: "POST", body },
  );
  return (await response.json()) as DriveBackupFile;
}

export async function downloadBackup(
  token: string,
  file: DriveBackupFile,
): Promise<EnergyPlannerExportData> {
  const response = await drive(`${FILES_URL}/${file.id}?alt=media`, token);
  return (await response.json()) as EnergyPlannerExportData;
}
