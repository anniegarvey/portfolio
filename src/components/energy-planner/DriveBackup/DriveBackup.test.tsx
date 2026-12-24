import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyBackupData,
  createBackupData,
  type EnergyPlannerExportData,
} from "@/components/energy-planner/ImportExport/ImportExport.utils";
import * as drive from "@/lib/energy-planner/driveBackup";
import { DriveAutoSync, DriveBackup } from ".";
import { AUTO_SYNC_INTERVAL_MS } from "./useDriveBackup";

vi.mock("@/components/energy-planner/ImportExport", () => ({
  ImportExport: () => <div>Export Import</div>,
}));
vi.mock("@/components/energy-planner/ImportExport/ImportExport.utils");
vi.mock("@/lib/energy-planner/driveBackup", async (importOriginal) => ({
  ...(await importOriginal<typeof drive>()),
  preloadGoogleSignIn: vi.fn(() => Promise.resolve()),
  requestToken: vi.fn(),
  revokeToken: vi.fn(),
  findBackupFile: vi.fn(),
  uploadBackup: vi.fn(),
  downloadBackup: vi.fn(),
}));

/** This device's data, as createBackupData sees it. */
let local: Record<string, unknown>;
/** The copy in Drive, if any. */
let remote: { id: string; modifiedTime: string; backup: string } | null;
let revision = 0;
const reload = vi.fn();

const backup = (data: Record<string, unknown>) =>
  ({ version: "9.0.0", exportDate: "", data }) as EnergyPlannerExportData;

/** Another device uploads to Drive. */
function otherDeviceUploads(data: Record<string, unknown>) {
  revision += 1;
  remote = {
    id: "f1",
    modifiedTime: `2026-12-01T10:00:0${revision}.000Z`,
    backup: JSON.stringify(backup(data)),
  };
}

function config(body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve({ json: () => Promise.resolve(body) })),
  );
}

function giveToken() {
  localStorage.setItem(
    "drive-backup-token",
    JSON.stringify({ token: "tok", expiresAt: Date.now() + 3_600_000 }),
  );
}

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", {
    value: state,
    configurable: true,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

async function openPanel() {
  render(<DriveBackup />);
  fireEvent.click(await screen.findByRole("button", { name: "Backup" }));
}

/** Connected, in step with a Drive copy holding `data`. */
async function connectedInStep(data: Record<string, unknown>) {
  local = data;
  otherDeviceUploads(data);
  const synced = backup(data);
  await drive.saveSyncBase(synced);
  drive.saveDriveState({
    connected: true,
    lastBackupAt: new Date().toISOString(),
    lastBackupHash: drive.hashBackup(synced),
    remoteModifiedTime: remote?.modifiedTime,
  });
  giveToken();
}

describe("DriveBackup", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    localStorage.clear();
    await drive.forgetDrive();
    local = { points: 1 };
    remote = null;
    config({ enabled: true, clientId: "client" });
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
    vi.mocked(createBackupData).mockImplementation(async () => backup(local));
    vi.mocked(applyBackupData).mockImplementation(async (data) => {
      local = data.data as Record<string, unknown>;
    });
    vi.mocked(drive.requestToken).mockResolvedValue("tok");
    vi.mocked(drive.findBackupFile).mockImplementation(async () =>
      remote ? { id: remote.id, modifiedTime: remote.modifiedTime } : null,
    );
    vi.mocked(drive.downloadBackup).mockImplementation(async () =>
      JSON.parse(remote?.backup ?? "null"),
    );
    vi.mocked(drive.uploadBackup).mockImplementation(async (_token, json) => {
      otherDeviceUploads(JSON.parse(json).data);
      return { id: "f1", modifiedTime: remote?.modifiedTime ?? "" };
    });
    Object.defineProperty(window, "location", {
      value: { reload },
      writable: true,
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("offers only the file backup when Drive isn't set up on the server", async () => {
    config({ enabled: false });
    await openPanel();
    await act(async () => {});

    expect(screen.getByText("Save or load a backup file:")).toBeInTheDocument();
    expect(screen.getByText("Export Import")).toBeInTheDocument();
    expect(screen.queryByText(/Google Drive/)).not.toBeInTheDocument();
  });

  it("offers only the file backup when the server can't be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );
    await openPanel();
    await act(async () => {});

    expect(screen.queryByText(/Google Drive/)).not.toBeInTheDocument();
  });

  it("connects and makes the first backup", async () => {
    await openPanel();
    fireEvent.click(
      screen.getByRole("button", { name: "Connect Google Drive" }),
    );

    expect(
      await screen.findByText(/Synced with Google Drive just now/),
    ).toBeInTheDocument();
    expect(drive.requestToken).toHaveBeenCalledWith("client");
    expect(JSON.parse(remote?.backup ?? "").data).toEqual({ points: 1 });
    expect(screen.getByText("Or use a backup file:")).toBeInTheDocument();
  });

  it("merges in a backup made on another device when connecting", async () => {
    local = { oneOffActivities: [{ id: "here" }] };
    otherDeviceUploads({ oneOffActivities: [{ id: "there" }] });
    await openPanel();
    fireEvent.click(
      screen.getByRole("button", { name: "Connect Google Drive" }),
    );

    await waitFor(() => expect(reload).toHaveBeenCalled());
    const ids = (data: unknown) =>
      (data as { oneOffActivities: { id: string }[] }).oneOffActivities.map(
        (a) => a.id,
      );
    expect(ids(local)).toEqual(["here", "there"]);
    expect(ids(JSON.parse(remote?.backup ?? "").data)).toEqual([
      "here",
      "there",
    ]);
  });

  it("pulls another device's changes on open and reloads to show them", async () => {
    await connectedInStep({ points: 10 });
    otherDeviceUploads({ points: 25 });

    await act(async () => {
      render(<DriveBackup />);
    });

    await waitFor(() => expect(reload).toHaveBeenCalled());
    expect(local.points).toBe(25);
  });

  it("syncs without the Backup button on the page", async () => {
    await connectedInStep({ points: 10 });
    otherDeviceUploads({ points: 25 });

    await act(async () => {
      render(<DriveAutoSync />);
    });

    await waitFor(() => expect(reload).toHaveBeenCalled());
    expect(local.points).toBe(25);
  });

  it("loads nothing from Google in the background until connected", async () => {
    await act(async () => {
      render(<DriveAutoSync />);
    });

    expect(fetch).not.toHaveBeenCalled();
    expect(drive.preloadGoogleSignIn).not.toHaveBeenCalled();
  });

  it("does nothing when both sides are already in step", async () => {
    await connectedInStep({ points: 10 });
    await act(async () => {
      render(<DriveBackup />);
    });
    await act(async () => {});

    expect(drive.uploadBackup).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it("pushes this device's changes when hidden, and only when changed", async () => {
    await connectedInStep({ points: 10 });
    await act(async () => {
      render(<DriveBackup />);
    });

    await act(async () => setVisibility("hidden"));
    expect(drive.uploadBackup).not.toHaveBeenCalled();

    local = { points: 11 };
    await act(async () => setVisibility("hidden"));
    await waitFor(() => expect(drive.uploadBackup).toHaveBeenCalledTimes(1));
    expect(JSON.parse(remote?.backup ?? "").data.points).toBe(11);
  });

  it("reloads on coming back when a sync while hidden changed this device", async () => {
    await connectedInStep({ points: 10 });
    await act(async () => {
      render(<DriveBackup />);
    });
    otherDeviceUploads({ points: 30 });

    await act(async () => setVisibility("hidden"));
    await waitFor(() => expect(applyBackupData).toHaveBeenCalled());
    expect(reload).not.toHaveBeenCalled();

    await act(async () => setVisibility("visible"));
    expect(reload).toHaveBeenCalled();
  });

  it("syncs on coming back to the app", async () => {
    await connectedInStep({ points: 10 });
    await act(async () => {
      render(<DriveBackup />);
    });
    otherDeviceUploads({ points: 30 });

    await act(async () => setVisibility("visible"));

    await waitFor(() => expect(reload).toHaveBeenCalled());
  });

  it("pushes every few minutes, but never pulls mid-use", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    await connectedInStep({ points: 10 });
    await act(async () => {
      render(<DriveBackup />);
    });

    local = { points: 12 };
    await act(async () => {
      vi.advanceTimersByTime(AUTO_SYNC_INTERVAL_MS);
    });
    await waitFor(() => expect(drive.uploadBackup).toHaveBeenCalledTimes(1));

    otherDeviceUploads({ points: 40 });
    local = { points: 13 };
    await act(async () => {
      vi.advanceTimersByTime(AUTO_SYNC_INTERVAL_MS);
    });
    await act(async () => {});
    expect(drive.uploadBackup).toHaveBeenCalledTimes(1);
    expect(applyBackupData).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("waits for a click once the token has expired", async () => {
    drive.saveDriveState({ connected: true });
    await openPanel();
    expect(drive.uploadBackup).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Sync now" }));
    await waitFor(() => expect(drive.uploadBackup).toHaveBeenCalled());
    expect(drive.requestToken).toHaveBeenCalled();
  });

  it("shows when a sign-in fails", async () => {
    vi.mocked(drive.requestToken).mockRejectedValue(new Error("Popup closed"));
    await openPanel();
    fireEvent.click(
      screen.getByRole("button", { name: "Connect Google Drive" }),
    );

    expect(await screen.findByText("Popup closed")).toBeInTheDocument();
  });

  it("disconnects, revokes access and forgets the sync history", async () => {
    await connectedInStep({ points: 10 });
    await openPanel();
    fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));

    expect(
      await screen.findByRole("button", { name: "Connect Google Drive" }),
    ).toBeInTheDocument();
    expect(drive.revokeToken).toHaveBeenCalledWith("tok");
    expect(drive.loadDriveState().connected).toBe(false);
    await expect(drive.loadSyncBase()).resolves.toBeUndefined();
  });
});
