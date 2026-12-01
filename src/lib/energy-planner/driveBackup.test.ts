import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EnergyPlannerExportData } from "@/components/energy-planner/ImportExport/ImportExport.utils";
import {
  downloadBackup,
  findBackupFile,
  forgetDrive,
  hashBackup,
  loadDriveState,
  loadSyncBase,
  loadToken,
  requestToken,
  revokeToken,
  saveDriveState,
  saveSyncBase,
  uploadBackup,
} from "./driveBackup";

const backup = (points: number, exportDate = "2026-11-30") =>
  ({
    version: "9.0.0",
    exportDate,
    data: { points },
  }) as never as EnergyPlannerExportData;

const json = (body: unknown, ok = true, status = 200) =>
  Promise.resolve({
    ok,
    status,
    json: () => Promise.resolve(body),
  } as Response);

describe("local state", () => {
  beforeEach(() => localStorage.clear());

  it("starts disconnected and remembers what was saved", () => {
    expect(loadDriveState()).toEqual({ connected: false });
    saveDriveState({ connected: true, lastBackupAt: "2026-11-30T10:00:00Z" });
    expect(loadDriveState()).toEqual({
      connected: true,
      lastBackupAt: "2026-11-30T10:00:00Z",
    });
  });

  it("reads corrupt state as disconnected", () => {
    localStorage.setItem("drive-backup", "{");
    expect(loadDriveState()).toEqual({ connected: false });
  });

  it("forgets the connection, token and sync history", async () => {
    saveDriveState({ connected: true });
    localStorage.setItem("drive-backup-token", "{}");
    await saveSyncBase(backup(1));
    await forgetDrive();
    expect(localStorage.length).toBe(0);
    await expect(loadSyncBase()).resolves.toBeUndefined();
  });

  it("keeps the backup both sides last agreed on", async () => {
    await saveSyncBase(backup(7));
    await expect(loadSyncBase()).resolves.toEqual(backup(7));
  });

  it("gives no token when none is saved or it is corrupt", () => {
    expect(loadToken()).toBeNull();
    localStorage.setItem("drive-backup-token", "{");
    expect(loadToken()).toBeNull();
  });
});

describe("hashBackup", () => {
  it("ignores when the backup was made", () => {
    expect(hashBackup(backup(1, "a"))).toBe(hashBackup(backup(1, "b")));
  });

  it("ignores the order of fields", () => {
    const a = { version: "", exportDate: "", data: { points: 1, zones: null } };
    const b = { version: "", exportDate: "", data: { zones: null, points: 1 } };
    expect(hashBackup(a as never)).toBe(hashBackup(b as never));
  });

  it("changes when the data does", () => {
    expect(hashBackup(backup(1))).not.toBe(hashBackup(backup(2)));
  });
});

describe("Drive files", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("finds the backup in the app folder with the token", async () => {
    const file = { id: "f1", modifiedTime: "2026-11-30T10:00:00Z" };
    fetchMock.mockReturnValue(json({ files: [file] }));

    await expect(findBackupFile("tok")).resolves.toEqual(file);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("spaces=appDataFolder");
    expect(new URL(url).searchParams.get("q")).toBe(
      "name = 'portfolio-backup.json'",
    );
    expect(init.headers.Authorization).toBe("Bearer tok");
  });

  it("finds nothing before the first backup", async () => {
    fetchMock.mockReturnValue(json({ files: [] }));
    await expect(findBackupFile("tok")).resolves.toBeNull();
  });

  it("creates the file in the app folder on first upload", async () => {
    const file = { id: "f1", modifiedTime: "t1" };
    fetchMock.mockReturnValue(json(file));

    await expect(uploadBackup("tok", '{"a":1}', null)).resolves.toEqual(file);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("uploadType=multipart&fields=id,modifiedTime");
    expect(init.method).toBe("POST");
    const metadata = (init.body as FormData).get("metadata");
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsText(metadata as Blob);
    });
    expect(JSON.parse(text)).toEqual({
      name: "portfolio-backup.json",
      parents: ["appDataFolder"],
    });
  });

  it("replaces the file once it exists", async () => {
    const file = { id: "f1", modifiedTime: "t2" };
    fetchMock.mockReturnValue(json(file));

    await expect(
      uploadBackup("tok", '{"a":1}', { id: "f1", modifiedTime: "t1" }),
    ).resolves.toEqual(file);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("/f1?uploadType=media&fields=id,modifiedTime");
    expect(init).toMatchObject({ method: "PATCH", body: '{"a":1}' });
  });

  it("downloads the backup's contents", async () => {
    fetchMock.mockReturnValue(json(backup(5)));
    await expect(
      downloadBackup("tok", { id: "f1", modifiedTime: "" }),
    ).resolves.toEqual(backup(5));
    expect(fetchMock.mock.calls[0][0]).toContain("/f1?alt=media");
  });

  it("says what Drive answered when a request fails", async () => {
    fetchMock.mockReturnValue(json({}, false, 403));
    await expect(findBackupFile("tok")).rejects.toThrow(
      "Google Drive answered 403.",
    );
  });
});

describe("sign-in", () => {
  let tokenResponse: { access_token?: string; expires_in?: number };
  let closed = false;
  const revoke = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    closed = false;
    tokenResponse = { access_token: "tok", expires_in: 3600 };
    window.google = {
      accounts: {
        oauth2: {
          initTokenClient: (config) => ({
            requestAccessToken: () =>
              closed
                ? config.error_callback?.({ type: "popup_closed" })
                : config.callback(tokenResponse),
          }),
          revoke,
        },
      },
    };
    // Google's script "loads" as soon as it is added to the page.
    vi.spyOn(document.head, "appendChild").mockImplementation((node) => {
      (node as HTMLScriptElement).onload?.(new Event("load"));
      return node;
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it("saves the token until shortly before it expires", async () => {
    vi.useFakeTimers({ now: 0 });
    await expect(requestToken("client")).resolves.toBe("tok");
    expect(loadToken(0)).toBe("tok");
    expect(loadToken(3_540_001)).toBeNull();
    vi.useRealTimers();
  });

  it("fails when Google gives no token", async () => {
    tokenResponse = {};
    await expect(requestToken("client")).rejects.toThrow(
      "Google didn't give access to Drive.",
    );
  });

  it("fails when the popup is closed", async () => {
    closed = true;
    await expect(requestToken("client")).rejects.toThrow(
      "Google sign-in was closed before it finished.",
    );
  });

  it("revokes a token", async () => {
    await revokeToken("tok");
    expect(revoke).toHaveBeenCalledWith("tok");
  });
});
