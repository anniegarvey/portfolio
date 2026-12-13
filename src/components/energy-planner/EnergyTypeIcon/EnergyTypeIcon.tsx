import { getEnergyTypeIcon } from "../../../lib/energy-planner/capacityReadings";
import type { EnergyTypeConfig } from "../../../lib/energy-planner/schema";
import { ICONS } from "./icons";

/** Decorative: always pair it with the type's label as text. */
export function EnergyTypeIcon({
  type,
  size = 12,
}: {
  type: EnergyTypeConfig;
  size?: number;
}) {
  const { Icon } = ICONS[getEnergyTypeIcon(type)];
  return <Icon aria-hidden size={size} />;
}
