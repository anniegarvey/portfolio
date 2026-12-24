import { z } from "zod";
import {
  type BonsaiGameState,
  BonsaiGameStateSchema,
} from "@/lib/bonsai/schema";
import { loadBonsaiState, saveBonsaiState } from "@/lib/bonsai/storage";
import { loadPresets, type Preset, savePresets } from "@/lib/drift/presets";
import {
  type DriftSettings,
  DriftSettingsSchema,
  loadSettings as loadDriftSettings,
  saveSettings as saveDriftSettings,
} from "@/lib/drift/settings";
import {
  loadPlannerSettings,
  savePlannerSettings,
} from "@/lib/energy-planner/preferences";
import type {
  Activity,
  DayPlan,
  EnergyTypeConfig,
  ZoneConfig,
} from "@/lib/energy-planner/schema";
import {
  fetchActivities,
  fetchAllDayPlanDates,
  fetchDayPlan,
  fetchEnergyTypes,
  fetchZones,
  storeActivities,
  storeDayPlan,
  storeEnergyTypes,
  storeZones,
} from "@/lib/energy-planner/storage";
import { type GladeState, GladeStateSchema } from "@/lib/glade/schema";
import { loadGladeState, saveGladeState } from "@/lib/glade/storage";
import {
  type MeadowmereState,
  MeadowmereStateSchema,
} from "@/lib/meadowmere/schema";
import {
  loadMeadowmereState,
  saveMeadowmereState,
} from "@/lib/meadowmere/storage";
import {
  LAST_ACTIVE_DATE_KEY,
  POINTS_STORAGE_KEY,
  PRESTIGE_STORAGE_KEY,
} from "@/lib/points/keys";
import {
  loadPrestigeState,
  type PrestigeState,
  PrestigeStateSchema,
  savePrestigeState,
} from "@/lib/points/prestige";
import type { WellnessConfig, WellnessEntry } from "@/lib/wellness/schema";
import {
  WellnessConfigSchema,
  WellnessEntrySchema,
} from "@/lib/wellness/schema";
import {
  fetchWellnessConfig,
  fetchWellnessEntries,
  storeWellnessConfig,
  storeWellnessEntries,
} from "@/lib/wellness/storage";

export interface EnergyPlannerExportData {
  version: string;
  exportDate: string;
  data: {
    oneOffActivities: Activity[] | null;
    repeatingActivities: Activity[] | null;
    energyTypes: EnergyTypeConfig[] | null;
    zones: ZoneConfig[] | null;
    dayPlans: { date: string; plan: DayPlan }[] | null;
    wellnessConfig: WellnessConfig | null;
    wellnessEntries: WellnessEntry[] | null;
    points: number | null;
    bonsaiGameState: BonsaiGameState | null;
    gladeGameState: GladeState | null;
    /** Restart bonuses behind the points multiplier (v8+). */
    pointsPrestige: PrestigeState | null;
    /** Meadowmere and Drift (v9+). */
    meadowmereGameState?: MeadowmereState | null;
    driftSettings?: DriftSettings | null;
    driftPresets?: Preset[] | null;
    /** Planner settings, by storage key (v10+). */
    plannerSettings?: Record<string, string> | null;
    /** The last day points were earned, which Bonsai growth needs (v10+). */
    lastActiveDate?: string | null;
  };
}

const EXPORT_VERSION = "10.0.0"; // Added planner settings and the last active date

function loadPoints(): number | null {
  const stored = localStorage.getItem(POINTS_STORAGE_KEY);
  if (stored === null) return null;
  const n = parseInt(stored, 10);
  return Number.isNaN(n) ? null : n;
}

/**
 * Gathers every app's saved data (planner, wellness, points and the games)
 * into one backup, shared by the file export and Google Drive backup.
 */
export async function createBackupData(): Promise<EnergyPlannerExportData> {
  const dates = await fetchAllDayPlanDates();
  const dayPlans: { date: string; plan: DayPlan }[] = [];

  for (const date of dates) {
    const plan = await fetchDayPlan(date);
    if (plan) {
      dayPlans.push({ date, plan });
    }
  }

  const [allActivities, energyTypes, zones, wellnessConfig, wellnessEntries] =
    await Promise.all([
      fetchActivities(),
      fetchEnergyTypes(),
      fetchZones(),
      fetchWellnessConfig(),
      fetchWellnessEntries(),
    ]);

  return {
    version: EXPORT_VERSION,
    exportDate: new Date().toISOString(),
    data: {
      oneOffActivities: allActivities?.filter((a) => !a.repeatConfig) ?? null,
      repeatingActivities:
        allActivities?.filter((a) => !!a.repeatConfig) ?? null,
      energyTypes: energyTypes ?? null,
      zones: zones ?? null,
      dayPlans: dayPlans.length > 0 ? dayPlans : null,
      wellnessConfig: wellnessConfig ?? null,
      wellnessEntries: wellnessEntries.length > 0 ? wellnessEntries : null,
      points: loadPoints(),
      bonsaiGameState: loadBonsaiState(),
      gladeGameState: loadGladeState(),
      pointsPrestige:
        localStorage.getItem(PRESTIGE_STORAGE_KEY) === null
          ? null
          : loadPrestigeState(),
      meadowmereGameState: loadMeadowmereState(),
      driftSettings: loadDriftSettings(),
      driftPresets: loadPresets(),
      plannerSettings: loadPlannerSettings(),
      lastActiveDate: localStorage.getItem(LAST_ACTIVE_DATE_KEY),
    },
  };
}

/**
 * Exports all energy planner data from IndexedDB to a JSON file
 */
export async function exportEnergyPlannerData(): Promise<void> {
  const exportData = await createBackupData();
  const jsonString = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `energy-planner-backup-${new Date().toISOString().split("T")[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Validates and stores the wellness config and entries from imported data.
 * @throws Error if either the config or entries fail schema validation
 */
async function importWellnessData(
  data: EnergyPlannerExportData["data"],
): Promise<void> {
  if (data.wellnessConfig) {
    const configResult = WellnessConfigSchema.safeParse(data.wellnessConfig);
    if (!configResult.success) {
      throw new Error("Invalid wellness config in backup file.");
    }
    await storeWellnessConfig(configResult.data);
  }
  if (data.wellnessEntries) {
    const entriesResult = z
      .array(WellnessEntrySchema)
      .safeParse(data.wellnessEntries);
    if (!entriesResult.success) {
      throw new Error("Invalid wellness entries in backup file.");
    }
    await storeWellnessEntries(entriesResult.data);
  }
}

/**
 * Validates and stores the points balance and game states from imported
 * data. Backups older than v7 simply don't carry these fields, and those
 * older than v8 carry no restart bonuses.
 * @throws Error if a game state fails schema validation
 */
function importGameData(data: EnergyPlannerExportData["data"]): void {
  if (typeof data.points === "number" && !Number.isNaN(data.points)) {
    localStorage.setItem(POINTS_STORAGE_KEY, String(data.points));
  }
  if (data.bonsaiGameState) {
    const result = BonsaiGameStateSchema.safeParse(data.bonsaiGameState);
    if (!result.success) {
      throw new Error("Invalid bonsai game state in backup file.");
    }
    saveBonsaiState(result.data);
  }
  if (data.gladeGameState) {
    const result = GladeStateSchema.safeParse(data.gladeGameState);
    if (!result.success) {
      throw new Error("Invalid glade game state in backup file.");
    }
    saveGladeState(result.data);
  }
  if (data.pointsPrestige) {
    const result = PrestigeStateSchema.safeParse(data.pointsPrestige);
    if (!result.success) {
      throw new Error("Invalid points multiplier in backup file.");
    }
    savePrestigeState(result.data);
  }
}

/**
 * Validates and stores Meadowmere and Drift, which backups carry from v9.
 * @throws Error if either fails schema validation
 */
function importMeadowmereAndDrift(data: EnergyPlannerExportData["data"]): void {
  if (data.meadowmereGameState) {
    const result = MeadowmereStateSchema.safeParse(data.meadowmereGameState);
    if (!result.success) {
      throw new Error("Invalid meadowmere game state in backup file.");
    }
    saveMeadowmereState(result.data);
  }
  if (data.driftSettings) {
    const result = DriftSettingsSchema.safeParse(data.driftSettings);
    if (!result.success) {
      throw new Error("Invalid drift settings in backup file.");
    }
    saveDriftSettings(result.data);
  }
  if (Array.isArray(data.driftPresets)) {
    savePresets(data.driftPresets);
  }
}

/**
 * Validates and stores the planner settings and the last day points were
 * earned, which backups carry from v10.
 * @throws Error if either fails schema validation
 */
function importSettings(data: EnergyPlannerExportData["data"]): void {
  if (data.plannerSettings) {
    const result = z
      .record(z.string(), z.string())
      .safeParse(data.plannerSettings);
    if (!result.success) {
      throw new Error("Invalid planner settings in backup file.");
    }
    savePlannerSettings(result.data);
  }
  if (data.lastActiveDate) {
    const result = z.iso.date().safeParse(data.lastActiveDate);
    if (!result.success) {
      throw new Error("Invalid last active date in backup file.");
    }
    localStorage.setItem(LAST_ACTIVE_DATE_KEY, result.data);
  }
}

/**
 * Imports energy planner data from a JSON file into IndexedDB
 * @param file - The JSON file to import
 * @throws Error if file is invalid or parsing fails
 */
export async function importEnergyPlannerData(file: File): Promise<void> {
  if (!file.type.includes("json")) {
    throw new Error("Invalid file type. Please select a JSON file.");
  }

  const text = await file.text();
  await applyBackupData(JSON.parse(text) as EnergyPlannerExportData);

  // Reload the page to reflect the imported data
  window.location.reload();
}

/**
 * Writes a backup (from a file or Google Drive) into this device's storage,
 * replacing what is there for every app the backup carries.
 * @throws Error if the backup is malformed or fails schema validation
 */
export async function applyBackupData(
  data: EnergyPlannerExportData,
): Promise<void> {
  // Validate the structure
  if (!(data.version && data.data)) {
    throw new Error("Invalid file format. Missing required fields.");
  }

  // Import the data — merge both lists into the single unified store
  const allActivities: Activity[] = [
    ...(data.data.oneOffActivities ?? []),
    ...(data.data.repeatingActivities ?? []),
  ];
  if (allActivities.length > 0) {
    await storeActivities(allActivities);
  }
  if (data.data.energyTypes) {
    await storeEnergyTypes(data.data.energyTypes);
  }
  if (data.data.zones) {
    await storeZones(data.data.zones);
  }
  if (data.data.dayPlans) {
    for (const { date, plan } of data.data.dayPlans) {
      await storeDayPlan(date, plan);
    }
  }
  await importWellnessData(data.data);
  importGameData(data.data);
  importMeadowmereAndDrift(data.data);
  importSettings(data.data);
}
