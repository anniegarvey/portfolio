import {
  ALL_ANIMAL_IDS,
  ALL_CROP_IDS,
  ALL_NEIGHBOUR_IDS,
  ALL_QUEST_IDS,
  ALL_SITE_IDS,
  ANIMALS,
  CROPS,
  type FriendshipCondition,
  ITEMS,
  KEEPSAKES,
  type KeepsakeId,
  MAX_PLOTS,
  NEIGHBOURS,
  QUESTS,
  type QuestConfig,
  SITES,
} from "./catalog";
import { addItems, addSeeds, hasItems, itemCount } from "./inventory";
import { addFriendship, friendshipOf } from "./neighboursModule";
import type {
  AnimalId,
  ItemId,
  MeadowmereState,
  NeighbourId,
  QuestId,
  SiteId,
} from "./schema";
import { makeEmptyPlots } from "./storage";

/**
 * Where a quest sits for the player. Derived from state on every read — the
 * only thing stored is `completedQuestIds`, so progress can never desync from
 * the larder it's counted against.
 */
export type QuestStatus = "locked" | "active" | "ready" | "completed";

function meetsFriendship(
  state: MeadowmereState,
  conditions: readonly FriendshipCondition[] | undefined,
): boolean {
  return (conditions ?? []).every(
    ({ neighbourId, level }) => friendshipOf(state, neighbourId) >= level,
  );
}

/**
 * Whose quest opens this site up, or null if nothing does. A locked site is
 * otherwise a dead end — the player can see it from the first day and has no way
 * of knowing that the route through is a neighbour rather than a purchase or a
 * level. Derived from the reward table, so it cannot fall out of step with it.
 */
export function siteUnlockGiver(siteId: SiteId): NeighbourId | null {
  const quest = ALL_QUEST_IDS.map((id) => QUESTS[id]).find(
    (candidate) => candidate.reward.unlockSiteId === siteId,
  );
  return quest?.giverId ?? null;
}

/**
 * Keepsakes the farm has been given, in catalog quest order. Read off the
 * completed quests rather than stored, so a keepsake can never exist without
 * the quest that gave it.
 */
export function earnedKeepsakes(state: MeadowmereState): KeepsakeId[] {
  return ALL_QUEST_IDS.filter((id) => state.completedQuestIds.includes(id))
    .map((id) => QUESTS[id].reward.keepsakeId)
    .filter((id): id is KeepsakeId => id !== undefined);
}

/**
 * Who lives in the yard, in the order their quests are listed. Read off the
 * completed quests for the same reason keepsakes are.
 */
export function yardAnimals(state: MeadowmereState): AnimalId[] {
  return ALL_QUEST_IDS.filter((id) => state.completedQuestIds.includes(id))
    .map((id) => QUESTS[id].reward.animalId)
    .filter((id): id is AnimalId => id !== undefined);
}

/**
 * Who lives in the valley now, in catalog order: everyone nobody's quest brings
 * here, plus those whose quest is done.
 */
export function neighboursHere(state: MeadowmereState): NeighbourId[] {
  const stillToCome = ALL_QUEST_IDS.filter(
    (id) => !state.completedQuestIds.includes(id),
  ).map((id) => QUESTS[id].reward.neighbourId);
  return ALL_NEIGHBOUR_IDS.filter((id) => !stillToCome.includes(id));
}

/** Whether the otter has settled on this stretch of river. */
export function otterIsHere(state: MeadowmereState): boolean {
  return state.completedQuestIds.some((id) => QUESTS[id].reward.otter);
}

/** True when the quest's prerequisites are done and it should show on the board. */
export function isQuestUnlocked(
  state: MeadowmereState,
  quest: QuestConfig,
): boolean {
  const afterDone = (quest.unlock.afterQuestIds ?? []).every((id) =>
    state.completedQuestIds.includes(id),
  );
  return afterDone && meetsFriendship(state, quest.unlock.friendship);
}

/** True when everything the quest asks for is in hand right now. */
export function meetsRequirement(
  state: MeadowmereState,
  quest: QuestConfig,
): boolean {
  const items = quest.requirement.items ?? {};
  return (
    hasItems(state, items) &&
    meetsFriendship(state, quest.requirement.friendship)
  );
}

export function questStatus(
  state: MeadowmereState,
  questId: QuestId,
): QuestStatus {
  if (state.completedQuestIds.includes(questId)) return "completed";
  const quest = QUESTS[questId];
  if (!isQuestUnlocked(state, quest)) return "locked";
  return meetsRequirement(state, quest) ? "ready" : "active";
}

/** Quests the player can see: everything unlocked, in catalog order. */
export function visibleQuests(state: MeadowmereState): QuestConfig[] {
  return ALL_QUEST_IDS.map((id) => QUESTS[id]).filter(
    (quest) =>
      state.completedQuestIds.includes(quest.id) ||
      isQuestUnlocked(state, quest),
  );
}

/**
 * Visible quests as a list shows them: open ones first in catalog order, then
 * the settled ones, most recently handed in first, so what is next and what
 * was just earned are both at hand.
 */
export function questsOpenFirst(state: MeadowmereState): QuestConfig[] {
  const quests = visibleQuests(state);
  const newestFirst = [...state.completedQuestIds].reverse();
  return [
    ...quests.filter((quest) => !state.completedQuestIds.includes(quest.id)),
    ...newestFirst
      .map((id) => quests.find((quest) => quest.id === id))
      .filter((quest): quest is QuestConfig => quest !== undefined),
  ];
}

/**
 * Where an item comes from, so a quest's shopping list can say how to fill it
 * without spending a forage trip to find out. Every item is a crop's produce,
 * one site's material or one animal's gift (the catalog test keeps it that way).
 */
export function describeItemSource(itemId: ItemId): string {
  const crop = ALL_CROP_IDS.find((id) => CROPS[id].produceId === itemId);
  if (crop) {
    return `Grow it: plant ${CROPS[crop].name} seeds from the seed stall.`;
  }
  const animal = ALL_ANIMAL_IDS.find((id) => ANIMALS[id].itemId === itemId);
  if (animal) return `Collect it from ${ANIMALS[animal].name} in the yard.`;
  const site = ALL_SITE_IDS.find((id) => SITES[id].materials.includes(itemId));
  return `Forage it at ${site ? SITES[site].name : "the wilds"}.`;
}

/** Turns a quest's reward into a short human phrase for the card. */
export function describeReward(quest: QuestConfig): string {
  const { reward } = quest;
  const parts: string[] = [];

  for (const [cropId, count] of Object.entries(reward.seeds ?? {})) {
    parts.push(`${count} × ${CROPS[cropId as keyof typeof CROPS].name} seeds`);
  }
  for (const [itemId, count] of Object.entries(reward.items ?? {})) {
    parts.push(`${count} × ${ITEMS[itemId as keyof typeof ITEMS].name}`);
  }
  if (reward.unlockCropId) {
    parts.push(`${CROPS[reward.unlockCropId].name} unlocked`);
  }
  if (reward.unlockSiteId) {
    parts.push(`${SITES[reward.unlockSiteId].name} opened`);
  }
  if (reward.extraPlots) {
    parts.push(`${reward.extraPlots} more plots`);
  }
  if (reward.keepsakeId) {
    parts.push(
      `a ${KEEPSAKES[reward.keepsakeId].name.toLowerCase()} for the farm`,
    );
  }
  if (reward.animalId) {
    parts.push(`${ANIMALS[reward.animalId].name} for your yard`);
  }
  if (reward.neighbourId) {
    parts.push(`${NEIGHBOURS[reward.neighbourId].name} moves to the valley`);
  }
  if (reward.otter) {
    parts.push("an otter along the river");
  }
  if (reward.friendship) {
    parts.push(`+${reward.friendship} friendship`);
  }
  return parts.join(" · ");
}

/** One line of a quest's checklist, ready to render. */
export interface QuestProgressLine {
  key: string;
  /** Set on item lines, so the card can say where the item comes from. */
  itemId?: ItemId;
  label: string;
  glyph: string;
  have: number;
  need: number;
  met: boolean;
}

export function questProgress(
  state: MeadowmereState,
  quest: QuestConfig,
): QuestProgressLine[] {
  const itemLines = Object.entries(quest.requirement.items ?? {}).map(
    ([itemId, need]) => {
      const item = ITEMS[itemId as ItemId];
      const have = itemCount(state, itemId as ItemId);
      return {
        key: itemId,
        itemId: itemId as ItemId,
        label: item.name,
        glyph: item.glyph,
        have,
        need,
        met: have >= need,
      };
    },
  );

  const friendshipLines = (quest.requirement.friendship ?? []).map(
    ({ neighbourId, level }) => {
      const have = friendshipOf(state, neighbourId);
      return {
        key: `friendship-${neighbourId}`,
        label: `Friendship with ${NEIGHBOURS[neighbourId].name}`,
        glyph: NEIGHBOURS[neighbourId].glyph,
        have,
        need: level,
        met: have >= level,
      };
    },
  );

  return [...itemLines, ...friendshipLines];
}

/**
 * Hands in a ready quest: consumes the items it asked for and applies its
 * reward. Rewards are seeds, items, land and goodwill — never points, so the
 * Energy Planner stays the only place points are minted (ADR 0003, ADR 0005).
 * Returns null when the quest isn't ready.
 */
export function claimQuest(
  state: MeadowmereState,
  questId: QuestId,
): MeadowmereState | null {
  if (questStatus(state, questId) !== "ready") return null;
  const quest = QUESTS[questId];
  const { reward } = quest;

  // Friendship requirements are a standing relationship, not a cost — only
  // the item half of the requirement is consumed.
  let next: MeadowmereState = {
    ...state,
    completedQuestIds: [...state.completedQuestIds, questId],
  };
  for (const [itemId, needed] of Object.entries(
    quest.requirement.items ?? {},
  )) {
    const id = itemId as ItemId;
    next = {
      ...next,
      inventory: {
        ...next.inventory,
        [id]: Math.max(0, itemCount(next, id) - needed),
      },
    };
  }

  if (reward.items) next = addItems(next, reward.items);
  if (reward.seeds) next = addSeeds(next, reward.seeds);
  if (
    reward.unlockCropId &&
    !next.unlockedCropIds.includes(reward.unlockCropId)
  )
    next = {
      ...next,
      unlockedCropIds: [...next.unlockedCropIds, reward.unlockCropId],
    };
  if (
    reward.unlockSiteId &&
    !next.unlockedSiteIds.includes(reward.unlockSiteId)
  )
    next = {
      ...next,
      unlockedSiteIds: [...next.unlockedSiteIds, reward.unlockSiteId],
    };
  if (reward.extraPlots) {
    const room = Math.max(0, MAX_PLOTS - next.plots.length);
    next = {
      ...next,
      plots: [
        ...next.plots,
        ...makeEmptyPlots(Math.min(reward.extraPlots, room)),
      ],
    };
  }
  if (reward.friendship)
    next = addFriendship(next, quest.giverId, reward.friendship);

  return next;
}
