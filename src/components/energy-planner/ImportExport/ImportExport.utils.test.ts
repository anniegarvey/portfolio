import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createInitialState as createInitialBonsaiState,
  loadBonsaiState,
  saveBonsaiState,
} from "@/lib/bonsai/storage";
import { loadPresets, savePresets } from "@/lib/drift/presets";
import {
  DEFAULT_SETTINGS as DEFAULT_DRIFT_SETTINGS,
  loadSettings as loadDriftSettings,
  saveSettings as saveDriftSettings,
} from "@/lib/drift/settings";
import { BACKED_UP_SETTINGS } from "@/lib/energy-planner/preferences";
import {
  clearAll,
  fetchActivities,
  fetchDayPlan,
  fetchEnergyTypes,
  fetchZones,
  storeActivities,
  storeDayPlan,
  storeEnergyTypes,
} from "@/lib/energy-planner/storage";
import {
  createInitialState as createInitialGladeState,
  loadGladeState,
  saveGladeState,
} from "@/lib/glade/storage";
import {
  loadMeadowmereState,
  saveMeadowmereState,
} from "@/lib/meadowmere/storage";
import { makeMeadowmereState } from "@/lib/meadowmere/testFixtures";
import { LAST_ACTIVE_DATE_KEY, POINTS_STORAGE_KEY } from "@/lib/points/keys";
import { loadPointsMultiplier, recordRestart } from "@/lib/points/prestige";
import {
  fetchWellnessConfig,
  fetchWellnessEntries,
} from "@/lib/wellness/storage";
import {
  applyBackupData,
  createBackupData,
  exportEnergyPlannerData,
  importEnergyPlannerData,
} from "./ImportExport.utils";

describe("exportEnergyPlannerData", () => {
  let _createElementSpy: ReturnType<typeof vi.spyOn>;
  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let _revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let mockLink: {
    href: string;
    download: string;
    click: ReturnType<typeof vi.fn>;
  };

  async function setupExportMocks() {
    await clearAll();
    localStorage.clear();
    // Pre-populate storage with a one-off activity (no repeatConfig)
    await storeActivities([
      {
        id: "1",
        title: "Test",
        createdAt: new Date(),
        energyCost: { physical: 10 },
      },
    ]);
    await storeEnergyTypes([
      { id: "physical", label: "Physical", color: "#14b8a6", isPreset: true },
    ]);

    mockLink = { href: "", download: "", click: vi.fn() };
    _createElementSpy = vi
      .spyOn(document, "createElement")
      .mockReturnValue(mockLink as unknown as HTMLElement);
    vi.spyOn(document.body, "appendChild").mockReturnValue(
      mockLink as unknown as Node,
    );
    vi.spyOn(document.body, "removeChild").mockReturnValue(
      mockLink as unknown as Node,
    );

    createObjectURLSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-url");
    _revokeObjectURLSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
  }

  beforeEach(async () => {
    await setupExportMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("exports the correct JSON content with version and data", async () => {
    await exportEnergyPlannerData();

    const blobCall = createObjectURLSpy.mock.calls[0][0] as Blob;
    const reader = new FileReader();
    reader.readAsText(blobCall);

    return new Promise<void>((resolve) => {
      reader.onload = () => {
        const exportedData = JSON.parse(reader.result as string);
        expect(exportedData).toHaveProperty("version", "10.0.0");
        expect(exportedData).toHaveProperty("exportDate");
        expect(exportedData.data).toHaveProperty("oneOffActivities");
        expect(exportedData.data).toHaveProperty("repeatingActivities");
        expect(exportedData.data).toHaveProperty("energyTypes");
        expect(exportedData.data).toHaveProperty("zones");
        expect(exportedData.data).toHaveProperty("wellnessConfig");
        expect(exportedData.data).toHaveProperty("wellnessEntries");
        expect(exportedData.data).toHaveProperty("points", null);
        expect(exportedData.data).toHaveProperty("bonsaiGameState", null);
        expect(exportedData.data).toHaveProperty("gladeGameState", null);
        expect(exportedData.data).toHaveProperty("pointsPrestige", null);
        expect(exportedData.data).toHaveProperty("meadowmereGameState", null);
        resolve();
      };
    });
  });

  it("exports points and game state when present", async () => {
    localStorage.setItem(POINTS_STORAGE_KEY, "150");
    saveBonsaiState(createInitialBonsaiState());
    saveGladeState(createInitialGladeState());
    recordRestart("glade", 71);

    await exportEnergyPlannerData();

    const blobCall = createObjectURLSpy.mock.calls[0][0] as Blob;
    const reader = new FileReader();
    reader.readAsText(blobCall);

    return new Promise<void>((resolve) => {
      reader.onload = () => {
        const exportedData = JSON.parse(reader.result as string);
        expect(exportedData.data.points).toBe(150);
        expect(exportedData.data.bonsaiGameState.trees).toHaveLength(1);
        expect(exportedData.data.gladeGameState.visitors).toHaveLength(1);
        expect(exportedData.data.pointsPrestige).toEqual({
          meadowmere: { restarts: 0, bonusPercent: 0 },
          glade: { restarts: 1, bonusPercent: 71 },
        });
        resolve();
      };
    });
  });

  it("exports day plans if present", async () => {
    // Setup day plan
    await storeDayPlan("2026-01-01", {
      date: "2026-01-01",
      plannedInstances: [],
      dailyCapacity: { physical: 100 },
    });

    await exportEnergyPlannerData();

    const blobCall = createObjectURLSpy.mock.calls[0][0] as Blob;
    const reader = new FileReader();
    reader.readAsText(blobCall);

    return new Promise<void>((resolve) => {
      reader.onload = () => {
        const exportedData = JSON.parse(reader.result as string);
        expect(exportedData.data.dayPlans).toHaveLength(1);
        expect(exportedData.data.dayPlans[0].date).toBe("2026-01-01");
        resolve();
      };
    });
  });
});

describe("importEnergyPlannerData", () => {
  let reloadSpy: ReturnType<typeof vi.fn>;

  function setupImportMocks() {
    reloadSpy = vi.fn();
    Object.defineProperty(window, "location", {
      value: { reload: reloadSpy },
      writable: true,
    });
  }

  beforeEach(async () => {
    await clearAll();
    setupImportMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("imports valid JSON data and updates IndexedDB", async () => {
    const validData = {
      version: "4.0.0",
      exportDate: new Date().toISOString(),
      data: {
        oneOffActivities: [
          {
            id: "1",
            title: "Imported Activity",
            createdAt: new Date().toISOString(),
            energyCost: { physical: 10 },
          },
        ],
        repeatingActivities: [
          {
            id: "2",
            title: "Repeating Activity",
            createdAt: new Date().toISOString(),
            energyCost: { physical: 10 },
            repeatConfig: {
              frequency: 1,
              unit: "days",
              nextDueDate: "2026-01-01",
              defaultZoneId: "afternoon",
            },
          },
        ],
        energyTypes: [
          {
            id: "physical",
            label: "Physical",
            color: "#14b8a6",
            isPreset: true,
          },
        ],
        zones: [{ id: "morning", name: "Morning", order: 0 }],
        dayPlans: [
          {
            date: "2026-01-01",
            plan: {
              date: "2026-01-01",
              plannedInstances: [
                {
                  id: "inst-1",
                  sourceActivityId: "1",
                  completed: false,
                },
              ],
              dailyCapacity: { physical: 75 },
            },
          },
        ],
      },
    };

    const fileContent = JSON.stringify(validData);
    const file = new File([fileContent], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(fileContent);

    await importEnergyPlannerData(file);

    // Verify all activities were imported into the unified store
    const activities = await fetchActivities();
    expect(activities).toHaveLength(2);
    const imported = activities?.find((a) => a.title === "Imported Activity");
    expect(imported).toBeDefined();
    const repeating = activities?.find((a) => a.title === "Repeating Activity");
    expect(repeating).toBeDefined();
    expect(repeating?.repeatConfig?.defaultZoneId).toBe("afternoon");
    expect(repeating?.repeatConfig?.frequency).toBe(1);

    const types = await fetchEnergyTypes();
    expect(types).toHaveLength(1);

    const zones = await fetchZones();
    expect(zones).toHaveLength(1);
    expect(zones?.[0].id).toBe("morning");

    const dayPlan = await fetchDayPlan("2026-01-01");
    expect(dayPlan?.plannedInstances).toHaveLength(1);
    expect(dayPlan?.plannedInstances[0].sourceActivityId).toBe("1");

    expect(reloadSpy).toHaveBeenCalled();
  });
});

describe("importEnergyPlannerData - data handling", () => {
  let reloadSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    await clearAll();
    reloadSpy = vi.fn();
    Object.defineProperty(window, "location", {
      value: { reload: reloadSpy },
      writable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("handles null values in all data fields", async () => {
    const validData = {
      version: "4.0.0",
      exportDate: new Date().toISOString(),
      data: {
        oneOffActivities: null,
        repeatingActivities: null,
        capacity: null,
        energyTypes: null,
        zones: null,
        dayPlans: null,
      },
    };

    const fileContent = JSON.stringify(validData);
    const file = new File([fileContent], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(fileContent);

    await importEnergyPlannerData(file);
    expect(reloadSpy).toHaveBeenCalled();
  });

  it("imports partial data when some fields are null", async () => {
    const validData = {
      version: "4.0.0",
      exportDate: new Date().toISOString(),
      data: {
        oneOffActivities: [
          {
            id: "1",
            title: "Activity",
            createdAt: new Date().toISOString(),
            energyCost: { physical: 10 },
          },
        ],
        repeatingActivities: null,
        capacity: null,
        energyTypes: null,
        zones: null,
        dayPlans: null,
      },
    };

    const fileContent = JSON.stringify(validData);
    const file = new File([fileContent], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(fileContent);

    await importEnergyPlannerData(file);

    const activities = await fetchActivities();
    expect(activities).toHaveLength(1);
    expect(reloadSpy).toHaveBeenCalled();
  });

  it("throws error for invalid file type", async () => {
    const file = new File(["{}"], "backup.txt", {
      type: "text/plain",
    });

    await expect(importEnergyPlannerData(file)).rejects.toThrow(
      "Invalid file type. Please select a JSON file.",
    );
  });

  it("throws error for missing required fields", async () => {
    const invalidData = {
      // Missing version and data
    };

    const fileContent = JSON.stringify(invalidData);
    const file = new File([fileContent], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(fileContent);

    await expect(importEnergyPlannerData(file)).rejects.toThrow(
      "Invalid file format. Missing required fields.",
    );
  });

  it("round-trips wellness config and entries", async () => {
    const validData = {
      version: "6.0.0",
      exportDate: new Date().toISOString(),
      data: {
        oneOffActivities: null,
        repeatingActivities: null,
        energyTypes: null,
        zones: null,
        dayPlans: null,
        wellnessConfig: {
          enabled: true,
          anchorDate: "2026-01-01",
          frequency: 1,
          unit: "weeks",
          metrics: [
            {
              id: "a3f8d1c2-7b4e-4f9a-8c6d-1e2f3a4b5c6d",
              label: "Overall mood",
              lowLabel: "Low",
              highLabel: "Great",
            },
          ],
        },
        wellnessEntries: [
          {
            id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
            date: "2026-01-01",
            metrics: [
              {
                metricId: "a3f8d1c2-7b4e-4f9a-8c6d-1e2f3a4b5c6d",
                label: "Overall mood",
                value: 4,
              },
            ],
            note: "Feeling good",
          },
        ],
      },
    };

    const fileContent = JSON.stringify(validData);
    const file = new File([fileContent], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(fileContent);

    await importEnergyPlannerData(file);

    const restoredConfig = await fetchWellnessConfig();
    expect(restoredConfig?.enabled).toBe(true);
    expect(restoredConfig?.metrics).toHaveLength(1);
    expect(restoredConfig?.metrics[0].label).toBe("Overall mood");

    const restoredEntries = await fetchWellnessEntries();
    expect(restoredEntries).toHaveLength(1);
    expect(restoredEntries[0].date).toBe("2026-01-01");
    expect(restoredEntries[0].metrics[0].value).toBe(4);
    expect(restoredEntries[0].note).toBe("Feeling good");
  });

  it("throws for invalid wellnessConfig shape", async () => {
    const data = {
      version: "6.0.0",
      exportDate: new Date().toISOString(),
      data: {
        oneOffActivities: null,
        repeatingActivities: null,
        energyTypes: null,
        zones: null,
        dayPlans: null,
        wellnessConfig: { enabled: "yes" },
        wellnessEntries: null,
      },
    };
    const file = new File([JSON.stringify(data)], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(JSON.stringify(data));

    await expect(importEnergyPlannerData(file)).rejects.toThrow(
      "Invalid wellness config in backup file.",
    );
  });

  it("throws for invalid wellnessEntries shape", async () => {
    const data = {
      version: "6.0.0",
      exportDate: new Date().toISOString(),
      data: {
        oneOffActivities: null,
        repeatingActivities: null,
        energyTypes: null,
        zones: null,
        dayPlans: null,
        wellnessConfig: null,
        wellnessEntries: [
          {
            id: "not-a-uuid",
            date: "2026-01-01",
            metrics: [{ metricId: "bad", label: "x", value: 99 }],
          },
        ],
      },
    };
    const file = new File([JSON.stringify(data)], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(JSON.stringify(data));

    await expect(importEnergyPlannerData(file)).rejects.toThrow(
      "Invalid wellness entries in backup file.",
    );
  });

  it("round-trips points and both game states", async () => {
    localStorage.clear();
    const bonsaiState = createInitialBonsaiState();
    const gladeState = createInitialGladeState();
    const data = {
      version: "7.0.0",
      exportDate: new Date().toISOString(),
      data: {
        oneOffActivities: null,
        repeatingActivities: null,
        energyTypes: null,
        zones: null,
        dayPlans: null,
        wellnessConfig: null,
        wellnessEntries: null,
        points: 150,
        bonsaiGameState: bonsaiState,
        gladeGameState: gladeState,
      },
    };
    const fileContent = JSON.stringify(data);
    const file = new File([fileContent], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(fileContent);

    await importEnergyPlannerData(file);

    expect(localStorage.getItem(POINTS_STORAGE_KEY)).toBe("150");
    expect(loadBonsaiState()).toEqual(bonsaiState);
    expect(loadGladeState()).toEqual(gladeState);
  });

  it("restores the restart bonuses behind the points multiplier", async () => {
    localStorage.clear();
    const data = {
      version: "8.0.0",
      exportDate: new Date().toISOString(),
      data: {
        pointsPrestige: {
          meadowmere: { restarts: 1, bonusPercent: 64 },
          glade: { restarts: 1, bonusPercent: 71 },
        },
      },
    };
    const fileContent = JSON.stringify(data);
    const file = new File([fileContent], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(fileContent);

    await importEnergyPlannerData(file);

    expect(loadPointsMultiplier()).toBeCloseTo(2.35);
  });

  it("throws for an invalid points multiplier", async () => {
    const data = {
      version: "8.0.0",
      exportDate: new Date().toISOString(),
      data: { pointsPrestige: { glade: "lots" } },
    };
    const fileContent = JSON.stringify(data);
    const file = new File([fileContent], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(fileContent);

    await expect(importEnergyPlannerData(file)).rejects.toThrow(
      "Invalid points multiplier in backup file.",
    );
  });

  it("throws for invalid bonsai game state shape", async () => {
    const data = {
      version: "7.0.0",
      exportDate: new Date().toISOString(),
      data: {
        bonsaiGameState: { trees: "nope" },
      },
    };
    const fileContent = JSON.stringify(data);
    const file = new File([fileContent], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(fileContent);

    await expect(importEnergyPlannerData(file)).rejects.toThrow(
      "Invalid bonsai game state in backup file.",
    );
  });

  it("throws for invalid glade game state shape", async () => {
    const data = {
      version: "7.0.0",
      exportDate: new Date().toISOString(),
      data: {
        gladeGameState: { visitors: "nope" },
      },
    };
    const fileContent = JSON.stringify(data);
    const file = new File([fileContent], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(fileContent);

    await expect(importEnergyPlannerData(file)).rejects.toThrow(
      "Invalid glade game state in backup file.",
    );
  });

  it("imports pre-v6 files without wellness fields successfully", async () => {
    const data = {
      version: "5.0.0",
      exportDate: new Date().toISOString(),
      data: {
        oneOffActivities: null,
        repeatingActivities: null,
        energyTypes: null,
        zones: null,
        dayPlans: null,
      },
    };
    const file = new File([JSON.stringify(data)], "backup.json", {
      type: "application/json",
    });
    file.text = vi.fn().mockResolvedValue(JSON.stringify(data));

    await expect(importEnergyPlannerData(file)).resolves.toBeUndefined();
    expect(reloadSpy).toHaveBeenCalled();
  });
});

describe("createBackupData and applyBackupData", () => {
  beforeEach(async () => {
    await clearAll();
    localStorage.clear();
  });

  it("round-trips Meadowmere and Drift", async () => {
    const meadowmere = makeMeadowmereState();
    const drift = { ...DEFAULT_DRIFT_SETTINGS, swirl: 0.9 };
    const presets = [{ name: "Calm", settings: drift }];
    saveMeadowmereState(meadowmere);
    saveDriftSettings(drift);
    savePresets(presets);

    const backup = await createBackupData();
    expect(backup.version).toBe("10.0.0");
    localStorage.clear();
    await applyBackupData(backup);

    expect(loadMeadowmereState()).toEqual(meadowmere);
    expect(loadDriftSettings()).toEqual(drift);
    expect(loadPresets()).toEqual(presets);
  });

  it("throws for an invalid meadowmere game state", async () => {
    await expect(
      applyBackupData({
        version: "9.0.0",
        exportDate: "",
        data: { meadowmereGameState: { plots: "nope" } },
      } as never),
    ).rejects.toThrow("Invalid meadowmere game state in backup file.");
  });

  it("throws for invalid drift settings", async () => {
    await expect(
      applyBackupData({
        version: "9.0.0",
        exportDate: "",
        data: { driftSettings: "nope" },
      } as never),
    ).rejects.toThrow("Invalid drift settings in backup file.");
  });

  it("round-trips every planner setting and the last active date", async () => {
    for (const key of BACKED_UP_SETTINGS) localStorage.setItem(key, `${key}!`);
    localStorage.setItem(LAST_ACTIVE_DATE_KEY, "2026-01-02");
    localStorage.setItem("theme", "dark");
    localStorage.setItem("sound-muted", "true");

    const backup = await createBackupData();
    localStorage.clear();
    await applyBackupData(backup);

    for (const key of BACKED_UP_SETTINGS) {
      expect(localStorage.getItem(key)).toBe(`${key}!`);
    }
    expect(localStorage.getItem(LAST_ACTIVE_DATE_KEY)).toBe("2026-01-02");
    // These stay with the device
    expect(localStorage.getItem("theme")).toBeNull();
    expect(localStorage.getItem("sound-muted")).toBeNull();
  });

  it("leaves settings alone that a backup doesn't carry", async () => {
    localStorage.setItem("energy-planner-tips", "off");
    localStorage.setItem(LAST_ACTIVE_DATE_KEY, "2026-01-02");

    await applyBackupData({
      version: "10.0.0",
      exportDate: "",
      data: { plannerSettings: { theme: "dark" }, lastActiveDate: null },
    } as never);

    expect(localStorage.getItem("energy-planner-tips")).toBe("off");
    expect(localStorage.getItem(LAST_ACTIVE_DATE_KEY)).toBe("2026-01-02");
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it.each([
    [{ plannerSettings: { tips: 1 } }, "Invalid planner settings"],
    [{ lastActiveDate: "yesterday" }, "Invalid last active date"],
  ])("throws for invalid settings %o", async (data, message) => {
    await expect(
      applyBackupData({ version: "10.0.0", exportDate: "", data } as never),
    ).rejects.toThrow(`${message} in backup file.`);
  });

  it("leaves Drift alone for backups older than v9", async () => {
    const drift = { ...DEFAULT_DRIFT_SETTINGS, swirl: 0.9 };
    saveDriftSettings(drift);

    await applyBackupData({
      version: "8.0.0",
      exportDate: "",
      data: {},
    } as never);

    expect(loadDriftSettings()).toEqual(drift);
  });
});
