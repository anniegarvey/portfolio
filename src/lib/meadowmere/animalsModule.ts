import { ANIMALS } from "./catalog";
import { daysBetween } from "./farmingModule";
import { addItems } from "./inventory";
import { yardAnimals } from "./questsModule";
import type { AnimalId, ItemId, MeadowmereState } from "./schema";

/**
 * Days until an animal has something to give; 0 when it has now. Derived from
 * the date it last gave, like a crop's growth, so time away costs nothing.
 */
export function daysUntilReady(
  state: MeadowmereState,
  animalId: AnimalId,
  today: string,
): number {
  const last = state.animalsCollected?.[animalId];
  if (last === undefined) return 0;
  return Math.max(0, ANIMALS[animalId].daysBetween - daysBetween(last, today));
}

export function canCollect(
  state: MeadowmereState,
  animalId: AnimalId,
  today: string,
): boolean {
  return (
    yardAnimals(state).includes(animalId) &&
    daysUntilReady(state, animalId, today) === 0
  );
}

/** What an animal gave, for the result note. */
export interface CollectResult {
  state: MeadowmereState;
  animalId: AnimalId;
  itemId: ItemId;
  amount: number;
}

/** Takes what an animal has to give. Null when it has nothing yet. */
export function collectFromAnimal(
  state: MeadowmereState,
  animalId: AnimalId,
  today: string,
): CollectResult | null {
  if (!canCollect(state, animalId, today)) return null;
  const { itemId, amount } = ANIMALS[animalId];
  return {
    state: addItems(
      {
        ...state,
        animalsCollected: { ...state.animalsCollected, [animalId]: today },
      },
      { [itemId]: amount },
    ),
    animalId,
    itemId,
    amount,
  };
}
