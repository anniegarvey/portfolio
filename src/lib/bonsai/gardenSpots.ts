import type { BonsaiTree, GardenPosition } from "./schema";

export const GARDEN_MIDDLE: GardenPosition = { x: 50, y: 50 };

/** How close two trees can stand, in % of the garden, before they overlap. */
const TREE_WIDTH = 11;
const TREE_HEIGHT = 27;

// Two rows on the grass, working outwards from the middle, which is the part
// of the garden a phone opens on.
const SPOTS: GardenPosition[] = [0, 12, -12, 24, -24, 36, -36].flatMap((dx) => [
  { x: GARDEN_MIDDLE.x + dx, y: GARDEN_MIDDLE.y },
  { x: GARDEN_MIDDLE.x + dx, y: 78 },
]);

/** The nearest spot to the middle with room for a tree, or the middle itself. */
export function findOpenSpot(trees: BonsaiTree[]): GardenPosition {
  const isOpen = (spot: GardenPosition) =>
    trees.every(({ gardenPosition = GARDEN_MIDDLE }) => {
      return (
        Math.abs(gardenPosition.x - spot.x) >= TREE_WIDTH ||
        Math.abs(gardenPosition.y - spot.y) >= TREE_HEIGHT
      );
    });
  return SPOTS.find(isOpen) ?? GARDEN_MIDDLE;
}
