import { useLocalPreference } from "@/hooks/useLocalPreference";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import {
  DEFAULT_FINISHED_LOOK,
  FINISHED_LOOK_KEY,
  parseFinishedLook,
} from "@/lib/energy-planner/preferences";
import type { Activity } from "@/lib/energy-planner/schema";
import { FinishedFlower, FinishedPaint } from "./FinishFlourish";
import { finishColours } from "./finishColours";

interface FinishFlourishState {
  completed?: boolean;
  /** Play the animation, rather than showing how it ends. */
  animate: boolean;
}

/**
 * What a finished activity's card shows, by the planner's setting: a flower
 * beside its buttons, or paint behind everything. Never both.
 */
export function useFinishFlourish(
  activity: Activity,
  { completed, animate }: FinishFlourishState,
) {
  const { energyTypes } = useEnergyPlanner();
  const [storedLook] = useLocalPreference(
    FINISHED_LOOK_KEY,
    DEFAULT_FINISHED_LOOK,
  );
  const look = completed ? parseFinishedLook(storedLook) : "plain";
  const colours = finishColours(activity.energyCost, energyTypes);

  return {
    flower:
      look === "flower" ? (
        <FinishedFlower
          activityId={activity.id}
          animate={animate}
          colour={colours[0]}
        />
      ) : null,
    paint:
      look === "paint" ? (
        <FinishedPaint animate={animate} colours={colours} />
      ) : null,
  };
}
