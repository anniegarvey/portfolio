import type { EnergyPlannerExportData } from "@/components/energy-planner/ImportExport/ImportExport.utils";

/**
 * Backup to a hidden app folder in the user's own Google Drive. Only this
 * app can see the folder, and the data goes straight from the browser to
 * Google, never through our server.
 */

const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const GIS_SRC = "https://accounts.google.com/gsi/client";
const FILE_NAME = "portfolio-backup.json";
const FILES_URL = "https://www.googleapis.com/drive/v3/files";
const UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files";

const STATE_KEY = "drive-backup";
const TOKEN_KEY = "drive-backup-token";
/** Treat a token as expired this long before Google does. */
const TOKEN_MARGIN_MS = 60_000;

export interface DriveBackupState {
  connected: boolean;
  /** ISO time of the last successful backup from this device. */
  lastBackupAt?: string;
  /** Fingerprint of the data last uploaded, so it isn't sent again unchanged. */
  lastBackupHash?: string;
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

function saveToken(token: string, expiresInSeconds: number): void {
  localStorage.setItem(
    TOKEN_KEY,
    JSON.stringify({ token, expiresAt: Date.now() + expiresInSeconds * 1000 }),
  );
}

export function forgetDrive(): void {
  localStorage.removeItem(STATE_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

/** A short fingerprint of a backup's data, ignoring when it was made. */
export function hashBackup(backup: EnergyPlannerExportData): string {
  const text = JSON.stringify(backup.data);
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

/** Replaces the backup in Drive, creating it on first use. */
export async function uploadBackup(token: string, json: string): Promise<void> {
  const existing = await findBackupFile(token);
  if (existing) {
    await drive(`${UPLOAD_URL}/${existing.id}?uploadType=media`, token, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: json,
    });
    return;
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
  await drive(`${UPLOAD_URL}?uploadType=multipart`, token, {
    method: "POST",
    body,
  });
}

export async function downloadBackup(
  token: string,
  file: DriveBackupFile,
): Promise<EnergyPlannerExportData> {
  const response = await drive(`${FILES_URL}/${file.id}?alt=media`, token);
  return (await response.json()) as EnergyPlannerExportData;
}
