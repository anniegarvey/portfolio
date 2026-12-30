import type { Activity, EnergyTypeConfig } from "@/lib/energy-planner/schema";

/** An activity with no energy cost still finishes in the site's own colour. */
const NO_COST_COLOUR = "var(--color-primary-400)";

/** The colours of the energy an activity takes, most of it first. */
export function finishColours(
  energyCost: Activity["energyCost"],
  energyTypes: EnergyTypeConfig[],
): string[] {
  const colours = energyTypes
    .filter((type) => (energyCost[type.id] || 0) > 0)
    .sort((a, b) => energyCost[b.id] - energyCost[a.id])
    .map((type) => type.color);
  return colours.length > 0 ? colours : [NO_COST_COLOUR];
}

/** The same activity always grows the same flower. */
export function flowerKind(activityId: string, kinds: number): number {
  let sum = 0;
  for (const char of activityId) sum = (sum * 31 + char.charCodeAt(0)) % 9973;
  return sum % kinds;
}
