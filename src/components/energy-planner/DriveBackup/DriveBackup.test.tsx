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
} from "@/components/energy-planner/ImportExport/ImportExport.utils";
import * as drive from "@/lib/energy-planner/driveBackup";
import { DriveBackup } from ".";
import { AUTO_BACKUP_INTERVAL_MS } from "./useDriveBackup";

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

const file = { id: "f1", modifiedTime: "2026-11-29T09:00:00.000Z" };
let points = 1;
const reload = vi.fn();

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

async function openPanel() {
  render(<DriveBackup />);
  fireEvent.click(await screen.findByRole("button", { name: "Backup" }));
}

describe("DriveBackup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    points = 1;
    config({ enabled: true, clientId: "client" });
    vi.mocked(createBackupData).mockImplementation(async () => ({
      version: "9.0.0",
      exportDate: new Date().toISOString(),
      data: { points } as never,
    }));
    vi.mocked(drive.requestToken).mockResolvedValue("tok");
    vi.mocked(drive.findBackupFile).mockResolvedValue(null);
    Object.defineProperty(window, "location", {
      value: { reload },
      writable: true,
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("shows nothing when Drive backup isn't set up on the server", async () => {
    config({ enabled: false });
    const { container } = render(<DriveBackup />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it("shows nothing when the server can't be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );
    const { container } = render(<DriveBackup />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it("connects and makes the first backup", async () => {
    await openPanel();
    fireEvent.click(
      screen.getByRole("button", { name: "Connect Google Drive" }),
    );

    expect(
      await screen.findByText(/Backed up to Google Drive just now/),
    ).toBeInTheDocument();
    expect(drive.requestToken).toHaveBeenCalledWith("client");
    expect(drive.uploadBackup).toHaveBeenCalledWith("tok", expect.any(String));
    expect(drive.loadDriveState().connected).toBe(true);
  });

  it("offers to restore a backup made on another device, not overwrite it", async () => {
    vi.mocked(drive.findBackupFile).mockResolvedValue(file);
    vi.mocked(drive.downloadBackup).mockResolvedValue({
      version: "9.0.0",
      data: {},
    } as never);
    await openPanel();
    fireEvent.click(
      screen.getByRole("button", { name: "Connect Google Drive" }),
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Restore it here" }),
    );

    await waitFor(() => expect(reload).toHaveBeenCalled());
    expect(drive.uploadBackup).not.toHaveBeenCalled();
    expect(applyBackupData).toHaveBeenCalledWith({
      version: "9.0.0",
      data: {},
    });
    expect(drive.loadDriveState()).toMatchObject({
      connected: true,
      lastBackupAt: file.modifiedTime,
    });
  });

  it("can replace the Drive backup with this device instead", async () => {
    vi.mocked(drive.findBackupFile).mockResolvedValue(file);
    await openPanel();
    fireEvent.click(
      screen.getByRole("button", { name: "Connect Google Drive" }),
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Replace with this device" }),
    );

    expect(
      await screen.findByText(/Backed up to Google Drive/),
    ).toBeInTheDocument();
    expect(drive.uploadBackup).toHaveBeenCalled();
  });

  it("can cancel a restore", async () => {
    drive.saveDriveState({ connected: true });
    giveToken();
    vi.mocked(drive.findBackupFile).mockResolvedValue(file);
    await openPanel();
    fireEvent.click(screen.getByRole("button", { name: "Restore" }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(
      screen.getByRole("button", { name: "Back up now" }),
    ).toBeInTheDocument();
    expect(applyBackupData).not.toHaveBeenCalled();
  });

  it("says when there's nothing to restore", async () => {
    drive.saveDriveState({ connected: true });
    await openPanel();
    fireEvent.click(screen.getByRole("button", { name: "Restore" }));

    expect(
      await screen.findByText("There's no backup in your Drive yet."),
    ).toBeInTheDocument();
  });

  it("shows when a sign-in fails", async () => {
    vi.mocked(drive.requestToken).mockRejectedValue(new Error("Popup closed"));
    await openPanel();
    fireEvent.click(
      screen.getByRole("button", { name: "Connect Google Drive" }),
    );

    expect(await screen.findByText("Popup closed")).toBeInTheDocument();
  });

  it("backs up on open, when hidden and every few minutes, only when changed", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    drive.saveDriveState({
      connected: true,
      lastBackupAt: new Date().toISOString(),
    });
    giveToken();
    await act(async () => {
      render(<DriveBackup />);
    });
    await waitFor(() => expect(drive.uploadBackup).toHaveBeenCalledTimes(1));

    // Unchanged: nothing sent.
    Object.defineProperty(document, "visibilityState", {
      value: "hidden",
      configurable: true,
    });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(drive.uploadBackup).toHaveBeenCalledTimes(1);

    points = 2;
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(drive.uploadBackup).toHaveBeenCalledTimes(2));

    points = 3;
    await act(async () => {
      vi.advanceTimersByTime(AUTO_BACKUP_INTERVAL_MS);
    });
    await waitFor(() => expect(drive.uploadBackup).toHaveBeenCalledTimes(3));
    vi.useRealTimers();
  });

  it("waits for a click once the token has expired", async () => {
    drive.saveDriveState({ connected: true });
    await openPanel();
    expect(drive.uploadBackup).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Back up now" }));
    await waitFor(() => expect(drive.uploadBackup).toHaveBeenCalled());
    expect(drive.requestToken).toHaveBeenCalled();
  });

  it("disconnects and revokes access", async () => {
    drive.saveDriveState({ connected: true });
    giveToken();
    await openPanel();
    fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));

    expect(
      await screen.findByRole("button", { name: "Connect Google Drive" }),
    ).toBeInTheDocument();
    expect(drive.revokeToken).toHaveBeenCalledWith("tok");
    expect(drive.loadDriveState().connected).toBe(false);
  });
});
