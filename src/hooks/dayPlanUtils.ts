import { v5 as uuidv5 } from "uuid";
import type { PlannedInstance } from "@/lib/energy-planner/schema";

// UUID v5 URL namespace — gives projected instances a stable, deterministic ID
// so activityOrder entries survive page reloads.
const PROJECTED_INSTANCE_NAMESPACE = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

export function projectedInstanceId(
  sourceActivityId: string,
  date: string,
): string {
  return uuidv5(`${sourceActivityId}:${date}`, PROJECTED_INSTANCE_NAMESPACE);
}

/**
 * Merge instances into a persisted order.
 * Instances in storedOrder are placed first in their stored positions,
 * then any new instances (not in storedOrder) are appended.
 */
export function mergeInstancesWithOrder(
  instances: PlannedInstance[],
  storedOrder: string[] | undefined,
): PlannedInstance[] {
  if (!storedOrder || storedOrder.length === 0) {
    return instances;
  }

  const instanceMap = new Map(instances.map((i) => [i.id, i]));
  const ordered: PlannedInstance[] = [];

  for (const id of storedOrder) {
    const instance = instanceMap.get(id);
    if (instance) {
      ordered.push(instance);
      instanceMap.delete(id);
    }
  }

  // Append any instances not in the stored order (newly projected)
  for (const instance of instanceMap.values()) {
    ordered.push(instance);
  }

  return ordered;
}
