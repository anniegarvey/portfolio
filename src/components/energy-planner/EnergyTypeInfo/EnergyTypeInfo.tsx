import { Info } from "lucide-react";
import { Toggletip } from "@/components/Toggletip";
import { getEnergyTypeDescription } from "../../../lib/energy-planner/capacityReadings";
import type { EnergyTypeConfig } from "../../../lib/energy-planner/schema";

/**
 * A small info button beside an energy type's name that shows what the type
 * covers. Renders nothing for a type with no description. Keep it outside the
 * type's <label>, so pressing it doesn't focus the field.
 */
export function EnergyTypeInfo({ type }: { type: EnergyTypeConfig }) {
  const description = getEnergyTypeDescription(type);
  if (!description) return null;
  return (
    <Toggletip
      align="start"
      content={description}
      icon={<Info aria-hidden size={14} />}
      iconOnly
      label={`About ${type.label}`}
    />
  );
}
