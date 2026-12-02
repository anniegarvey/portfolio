import { z } from "zod";

export const WellnessUnitSchema = z.enum(["days", "weeks", "months"]);
export type WellnessUnit = z.infer<typeof WellnessUnitSchema>;

export const WellnessMetricSchema = z.object({
  id: z.string().uuid(),
  label: z.string().min(1),
  lowLabel: z.string().optional(),
  highLabel: z.string().optional(),
});
export type WellnessMetric = z.infer<typeof WellnessMetricSchema>;

export const WarningSignCategorySchema = z.enum([
  "physical",
  "emotional",
  "cognitive",
  "behavioural",
]);
export type WarningSignCategory = z.infer<typeof WarningSignCategorySchema>;

export const WarningSignSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  category: WarningSignCategorySchema,
});
export type WarningSign = z.infer<typeof WarningSignSchema>;

export const RecoveryLevelsSchema = z.object({
  daily: z.array(z.string()),
  weekly: z.array(z.string()),
  afterBurnout: z.array(z.string()),
});
export type RecoveryLevels = z.infer<typeof RecoveryLevelsSchema>;

export const BurnoutCheckInSchema = z.object({
  enabled: z.boolean(),
  signs: z.array(WarningSignSchema),
  /** Ticking this many signs or more puts the check-in in the amber zone */
  amberAt: z.number().int().min(1),
  /** Ticking this many signs or more puts the check-in in the red zone */
  redAt: z.number().int().min(1),
  levels: RecoveryLevelsSchema,
});
export type BurnoutCheckIn = z.infer<typeof BurnoutCheckInSchema>;

export const WellnessConfigSchema = z.object({
  enabled: z.boolean(),
  anchorDate: z.string(),
  frequency: z.number().int().min(1),
  unit: WellnessUnitSchema,
  metrics: z.array(WellnessMetricSchema),
  /** Absent until the user sets up the burnout check-in */
  burnout: BurnoutCheckInSchema.optional(),
});
export type WellnessConfig = z.infer<typeof WellnessConfigSchema>;

export const WellnessEntryMetricSchema = z.object({
  metricId: z.string().uuid(),
  label: z.string(),
  value: z.number().int().min(1).max(5).nullable(),
});
export type WellnessEntryMetric = z.infer<typeof WellnessEntryMetricSchema>;

export const BurnoutZoneSchema = z.enum(["green", "amber", "red"]);
export type BurnoutZone = z.infer<typeof BurnoutZoneSchema>;

export const WellnessEntryBurnoutSchema = z.object({
  /** Snapshots of the signs ticked, so history survives later edits */
  ticked: z.array(WarningSignSchema),
  /** How many signs were on the checklist at the time */
  outOf: z.number().int().min(0),
  zone: BurnoutZoneSchema,
});
export type WellnessEntryBurnout = z.infer<typeof WellnessEntryBurnoutSchema>;

export const WellnessEntrySchema = z.object({
  id: z.string().uuid(),
  date: z.string(),
  metrics: z.array(WellnessEntryMetricSchema),
  note: z.string().optional(),
  burnout: WellnessEntryBurnoutSchema.optional(),
});
export type WellnessEntry = z.infer<typeof WellnessEntrySchema>;

export const DEFAULT_WELLNESS_METRIC_ID =
  "a3f8d1c2-7b4e-4f9a-8c6d-1e2f3a4b5c6d";

export const DEFAULT_WELLNESS_METRICS: WellnessMetric[] = [
  {
    id: DEFAULT_WELLNESS_METRIC_ID,
    label: "Overall mood",
    lowLabel: "Low",
    highLabel: "Great",
  },
];
