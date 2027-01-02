"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  ChevronDown,
  Coins,
  Droplets,
  FlaskConical,
  Lock,
  RotateCcw,
  RotateCw,
  Scissors,
  ShoppingBag,
  Sprout,
  Square,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { keyframes, styled } from "next-yak";
import {
  type KeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { GardenBackground } from "@/components/bonsai/GardenBackground";
import { GrowthFlourish } from "@/components/bonsai/GrowthFlourish";
import {
  type ActiveTool,
  TreeSVG,
  WATER_CURSOR,
} from "@/components/bonsai/TreeSVG";
import {
  WaterSprinkles,
  type WaterSprinklesHandle,
} from "@/components/bonsai/WaterSprinkles";
import {
  type BackdropBox,
  measureTreeFrame,
  placeBackdrop,
  type TreeFrame,
} from "@/lib/bonsai/backdrop";
import { BACKGROUND_CONFIGS } from "@/lib/bonsai/backgroundConfigs";
import { FERTILISER_EFFECTS, SHOP_CATALOG } from "@/lib/bonsai/catalog";
import { useBonsai } from "@/lib/bonsai/context";
import type {
  BonsaiTree,
  FertiliserId,
  PotId,
  StandId,
} from "@/lib/bonsai/schema";
import { DEFAULT_BACKGROUND_ID } from "@/lib/bonsai/schema";
import { playWaterSound } from "@/lib/bonsai/sounds";
import { SPECIES_CONFIG } from "@/lib/bonsai/speciesConfig";

// ─── Prices ───────────────────────────────────────────────────────────────────

const TOOL_PRICES = Object.fromEntries(
  SHOP_CATALOG.filter((i) => i.category === "tool").map((i) => [i.id, i.cost]),
);

const CHEAPEST_POT_PRICE = Math.min(
  ...SHOP_CATALOG.filter((i) => i.category === "pot").map((i) => i.cost),
);
const CHEAPEST_STAND_PRICE = Math.min(
  ...SHOP_CATALOG.filter((i) => i.category === "stand").map((i) => i.cost),
);
const CHEAPEST_FERTILISER_PRICE = Math.min(
  ...SHOP_CATALOG.filter((i) => i.category === "fertiliser").map((i) => i.cost),
);

// ─── View Controls (rotate / zoom) ───────────────────────────────────────────

/** 45° per click — 8 clicks make a full turn. */
const ROTATE_STEP = Math.PI / 4;
const ZOOM_STEP = 0.25;
const ZOOM_MIN = 1;
// The tree's SVG box already crops tight to its own bounds (see cropTop in
// TreeSVG), so there's no slack to zoom into before the canopy top clips —
// 1.75 was picked by eye as the largest step that still keeps the apex in
// frame on the tallest mature trees.
const ZOOM_MAX = 1.75;

// ─── Watering wrapper ─────────────────────────────────────────────────────────

function onWaterKeyDown(e: KeyboardEvent, waterFn: () => void) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    waterFn();
  }
}

/**
 * Lines the garden scene up behind the tend view's tree so it stands against
 * the same patch as in the garden (see backdrop.ts). Remeasured whenever the
 * tree's art or the view changes size: growth, pruning and turning all
 * reshape the art. Null until measured, or with no garden to match.
 */
function useBackdrop(
  gardenFrame: TreeFrame | null,
  boxRef: RefObject<HTMLDivElement | null>,
  artRef: RefObject<HTMLDivElement | null>,
  tree: BonsaiTree,
  viewAngle: number,
) {
  const [backdrop, setBackdrop] = useState<BackdropBox | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tree and viewAngle reshape the art's viewBox, which the observer can't see when its size holds
  useLayoutEffect(() => {
    const box = boxRef.current;
    const art = artRef.current;
    if (!(gardenFrame && box && art)) {
      setBackdrop(null);
      return;
    }
    const measure = () => {
      const tendFrame = measureTreeFrame(box, art);
      setBackdrop(tendFrame ? placeBackdrop(gardenFrame, tendFrame) : null);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(art);
    return () => observer.disconnect();
  }, [gardenFrame, boxRef, artRef, tree, viewAngle]);
  return backdrop;
}

function WaterableSVGContainer({
  tree,
  activeTool,
  viewAngle,
  zoom,
  gardenFrame,
}: {
  tree: BonsaiTree;
  activeTool: ActiveTool;
  viewAngle: number;
  zoom: number;
  gardenFrame: TreeFrame | null;
}) {
  const { waterTree, state, growthEvents } = useBonsai();
  const isWatering = activeTool === "watering-can";
  const sprinklesRef = useRef<WaterSprinklesHandle>(null);
  const handleWater = useCallback(() => {
    waterTree(tree.id);
    playWaterSound(tree.speciesId);
  }, [tree.id, tree.speciesId, waterTree]);
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => onWaterKeyDown(e, handleWater),
    [handleWater],
  );
  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!isWatering) return;
      const rect = e.currentTarget.getBoundingClientRect();
      sprinklesRef.current?.start(e.clientX - rect.left, e.clientY - rect.top);
    },
    [isWatering],
  );
  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!isWatering) return;
      const rect = e.currentTarget.getBoundingClientRect();
      sprinklesRef.current?.move(e.clientX - rect.left, e.clientY - rect.top);
    },
    [isWatering],
  );
  const handlePointerEnd = useCallback(() => {
    sprinklesRef.current?.stop();
  }, []);

  const bgId = state.inventory.equippedBackgroundId ?? DEFAULT_BACKGROUND_ID;
  const bgConfig = BACKGROUND_CONFIGS[bgId];
  const zoomRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const backdrop = useBackdrop(gardenFrame, zoomRef, artRef, tree, viewAngle);
  const growth = growthEvents.find((e) => e.treeId === tree.id) ?? null;
  return (
    <SVGContainer
      aria-label={isWatering ? "Water the tree" : undefined}
      onClick={isWatering ? handleWater : undefined}
      onKeyDown={isWatering ? handleKeyDown : undefined}
      onPointerCancel={isWatering ? handlePointerEnd : undefined}
      onPointerDown={isWatering ? handlePointerDown : undefined}
      onPointerLeave={isWatering ? handlePointerEnd : undefined}
      onPointerMove={isWatering ? handlePointerMove : undefined}
      onPointerUp={isWatering ? handlePointerEnd : undefined}
      role={isWatering ? "button" : undefined}
      style={{
        borderColor: bgConfig.borderColor,
        cursor: isWatering ? WATER_CURSOR : undefined,
      }}
      tabIndex={isWatering ? 0 : undefined}
    >
      <ZoomWrapper ref={zoomRef} style={{ transform: `scale(${zoom})` }}>
        <Backdrop style={backdrop ?? undefined}>
          <GardenBackground backgroundId={bgId} />
        </Backdrop>
        {/* The breeze stops while the shears are out: the branch hit targets
            are a few pixels wide, and a target that drifts under the cursor
            is a tax on exactly the people this app is for. The growth surge
            and the watered lift still move them, but each is one short pass
            rather than a loop, and both need the shears and a growth in the
            same moment. */}
        {/* Measured in place of the tree's svg, which sways inside it. */}
        <div ref={artRef}>
          <TreeSVGLayer
            data-still={activeTool === "pruning-shears" || undefined}
          >
            <GrowthFlourish event={growth} variant="full">
              <TreeSVG
                activeTool={activeTool}
                cropTop
                growing={growth !== null}
                tree={tree}
                viewAngle={viewAngle}
              />
            </GrowthFlourish>
          </TreeSVGLayer>
        </div>
      </ZoomWrapper>
      <WaterSprinkles ref={sprinklesRef} />
    </SVGContainer>
  );
}

// ─── Accessory Dropdown (generic) ────────────────────────────────────────────

function AccessoryDropdown({
  tree,
  noun,
  items,
  equippedId,
  onEquip,
  onUnequip,
  icon,
  shopAnchorId,
  cheapestPrice,
  getEquippedId,
  onNavigateToShop,
}: {
  tree: BonsaiTree;
  noun: string;
  items: string[];
  equippedId: string | undefined;
  onEquip: (id: string) => void;
  onUnequip?: () => void;
  icon: ReactNode;
  shopAnchorId: string;
  cheapestPrice: number;
  getEquippedId: (t: BonsaiTree) => string | undefined;
  onNavigateToShop: (itemId: string) => void;
}) {
  const { state } = useBonsai();

  if (items.length === 0) {
    return (
      <LockedToolBtn
        onClick={() => onNavigateToShop(shopAnchorId)}
        title={`Buy a ${noun}`}
        type="button"
      >
        {icon}
        {noun}
        <ToolPrice>
          <Coins size={12} />
          From {cheapestPrice}
        </ToolPrice>
      </LockedToolBtn>
    );
  }

  const equippedByOthers = state.trees
    .filter((t) => t.id !== tree.id)
    .flatMap((t) => {
      const id = getEquippedId(t);
      return id ? [id] : [];
    });
  const uniqueItems = [...new Set(items)];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <AccessoryBtn title={`Change ${noun}`} type="button">
          {icon}
          {noun}
          <ChevronDown size={11} />
        </AccessoryBtn>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownContent align="start" sideOffset={4}>
          <DropdownLabel>Choose a {noun}</DropdownLabel>
          {onUnequip && (
            <DropdownItem
              data-active={!equippedId || undefined}
              onSelect={onUnequip}
            >
              No {noun.toLowerCase()}
              {!equippedId && <EquippedTag>Equipped</EquippedTag>}
            </DropdownItem>
          )}
          {uniqueItems.map((itemId) => {
            const countOwned = items.filter((i) => i === itemId).length;
            const countUsedElsewhere = equippedByOthers.filter(
              (i) => i === itemId,
            ).length;
            const available = countOwned - countUsedElsewhere > 0;
            const isEquipped = equippedId === itemId;
            const label =
              SHOP_CATALOG.find((i) => i.id === itemId)?.label ?? itemId;

            return (
              <DropdownItem
                data-active={isEquipped || undefined}
                disabled={!(available || isEquipped)}
                key={itemId}
                onSelect={() => onEquip(itemId)}
              >
                {label}
                {isEquipped && <EquippedTag>Equipped</EquippedTag>}
                {!(available || isEquipped) && (
                  <UnavailableTag>In use</UnavailableTag>
                )}
              </DropdownItem>
            );
          })}
          <DropdownSeparator />
          <DropdownItem onSelect={() => onNavigateToShop(shopAnchorId)}>
            <ShoppingBag size={12} />
            Buy more in shop
          </DropdownItem>
        </DropdownContent>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

// ─── Pot Dropdown ─────────────────────────────────────────────────────────────

function PotDropdown({
  tree,
  onNavigateToShop,
}: {
  tree: BonsaiTree;
  onNavigateToShop: (itemId: string) => void;
}) {
  const { state, equipPot } = useBonsai();
  return (
    <AccessoryDropdown
      cheapestPrice={CHEAPEST_POT_PRICE}
      equippedId={tree.equippedPotId}
      getEquippedId={(t) => t.equippedPotId}
      icon={<Square size={13} />}
      items={state.inventory.ownedPotIds}
      noun="Pot"
      onEquip={(id) => equipPot(tree.id, id as PotId)}
      onNavigateToShop={onNavigateToShop}
      shopAnchorId="simple-clay-small"
      tree={tree}
    />
  );
}

// ─── Stand Dropdown ───────────────────────────────────────────────────────────

function StandDropdown({
  tree,
  onNavigateToShop,
}: {
  tree: BonsaiTree;
  onNavigateToShop: (itemId: string) => void;
}) {
  const { state, equipStand, unequipStand } = useBonsai();
  return (
    <AccessoryDropdown
      cheapestPrice={CHEAPEST_STAND_PRICE}
      equippedId={tree.equippedStandId}
      getEquippedId={(t) => t.equippedStandId}
      icon={<Sprout size={13} />}
      items={state.inventory.ownedStandIds}
      noun="Stand"
      onEquip={(id) => equipStand(tree.id, id as StandId)}
      onNavigateToShop={onNavigateToShop}
      onUnequip={() => unequipStand(tree.id)}
      shopAnchorId="bamboo-mat-small"
      tree={tree}
    />
  );
}

// ─── Fertiliser Dropdown ──────────────────────────────────────────────────────

function FertiliserDropdown({
  tree,
  onNavigateToShop,
}: {
  tree: BonsaiTree;
  onNavigateToShop: (itemId: string) => void;
}) {
  const { state, applyFertiliser } = useBonsai();
  const owned = state.inventory.ownedFertiliserIds;

  if (owned.length === 0) {
    return (
      <LockedToolBtn
        onClick={() => onNavigateToShop("moisture-keeper-small")}
        title="Buy Fertiliser"
        type="button"
      >
        <FlaskConical size={13} />
        Fertilise
        <ToolPrice>
          <Coins size={12} />
          From {CHEAPEST_FERTILISER_PRICE}
        </ToolPrice>
      </LockedToolBtn>
    );
  }

  const counts = owned.reduce<Record<string, number>>((acc, id) => {
    acc[id] = (acc[id] ?? 0) + 1;
    return acc;
  }, {});
  const entries = Object.entries(counts) as [FertiliserId, number][];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <AccessoryBtn title="Apply Fertiliser" type="button">
          <FlaskConical size={13} />
          Fertilise
          <ChevronDown size={11} />
        </AccessoryBtn>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownContent align="start" sideOffset={4}>
          <DropdownLabel>Apply Fertiliser</DropdownLabel>
          {entries.map(([fertiliserId, count]) => {
            const label =
              SHOP_CATALOG.find((i) => i.id === fertiliserId)?.label ??
              fertiliserId;
            const effect = FERTILISER_EFFECTS[fertiliserId];
            const effectDesc =
              effect.type === "growth-tonic"
                ? `+${effect.bonusPerTick} days/tick · ${effect.duration} growth days`
                : `${effect.retentionDays} day retention · ${effect.duration} growth days`;

            return (
              <DropdownItem
                key={fertiliserId}
                onSelect={() => applyFertiliser(tree.id, fertiliserId)}
              >
                <FertiliserBtnInner>
                  <span>
                    {label} ×{count}
                  </span>
                  <FertiliserEffect>{effectDesc}</FertiliserEffect>
                </FertiliserBtnInner>
              </DropdownItem>
            );
          })}
          <DropdownSeparator />
          <DropdownItem
            onSelect={() => onNavigateToShop("moisture-keeper-small")}
          >
            <ShoppingBag size={12} />
            Buy more in shop
          </DropdownItem>
        </DropdownContent>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

// ─── Active Fertiliser Status ─────────────────────────────────────────────────

function ActiveFertiliserStatus({ tree }: { tree: BonsaiTree }) {
  const { growthTonic, moistureKeeper } = tree.activeFertilisers ?? {};
  if (!(growthTonic || moistureKeeper)) return null;

  return (
    <FertiliserStatus>
      {growthTonic && tree.activeDaysCount < growthTonic.expiresAtDay && (
        <FertiliserTag data-type="growth">
          <YellowDot />
          Growth Tonic ·{" "}
          {Math.ceil(growthTonic.expiresAtDay - tree.activeDaysCount)} days left
        </FertiliserTag>
      )}
      {moistureKeeper && tree.activeDaysCount < moistureKeeper.expiresAtDay && (
        <FertiliserTag data-type="moisture">
          <BlueDot />
          Moisture Keeper ·{" "}
          {Math.ceil(moistureKeeper.expiresAtDay - tree.activeDaysCount)} days
          left
        </FertiliserTag>
      )}
    </FertiliserStatus>
  );
}

// ─── Tool Bar ─────────────────────────────────────────────────────────────────

function TreeToolBar({
  activeTool,
  onSetTool,
  onNavigateToShop,
}: {
  activeTool: ActiveTool;
  onSetTool: (tool: ActiveTool) => void;
  onNavigateToShop: (itemId: string) => void;
}) {
  const { state } = useBonsai();
  const ownedTools = state.inventory.ownedToolIds;
  const hasWateringCan = ownedTools.includes("watering-can");
  const hasPruningShears = ownedTools.includes("pruning-shears");

  return (
    <ToolBar>
      {hasWateringCan ? (
        <ToolBtn
          aria-pressed={activeTool === "watering-can"}
          data-active={activeTool === "watering-can" || undefined}
          onClick={() => onSetTool("watering-can")}
          title="Watering Can"
          type="button"
        >
          <Droplets size={15} />
          Watering Can
        </ToolBtn>
      ) : (
        <LockedToolBtn
          onClick={() => onNavigateToShop("watering-can")}
          title="Watering Can (locked)"
          type="button"
        >
          <Lock size={13} />
          Watering Can
          <ToolPrice>
            <Coins size={12} />
            {TOOL_PRICES["watering-can"]}
          </ToolPrice>
        </LockedToolBtn>
      )}
      {hasPruningShears ? (
        <ToolBtn
          aria-pressed={activeTool === "pruning-shears"}
          data-active={activeTool === "pruning-shears" || undefined}
          onClick={() => onSetTool("pruning-shears")}
          title="Pruning Shears"
          type="button"
        >
          <Scissors size={15} />
          Pruning Shears
        </ToolBtn>
      ) : (
        <LockedToolBtn
          onClick={() => onNavigateToShop("pruning-shears")}
          title="Pruning Shears (locked)"
          type="button"
        >
          <Lock size={13} />
          Pruning Shears
          <ToolPrice>
            <Coins size={12} />
            {TOOL_PRICES["pruning-shears"]}
          </ToolPrice>
        </LockedToolBtn>
      )}
    </ToolBar>
  );
}

// ─── View Control Bar (rotate / zoom) ────────────────────────────────────────

function ViewControlBar({
  onRotateLeft,
  onRotateRight,
  onZoomOut,
  onZoomIn,
  canZoomOut,
  canZoomIn,
}: {
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  canZoomOut: boolean;
  canZoomIn: boolean;
}) {
  return (
    <ViewBar>
      <ViewBtn aria-label="Rotate left" onClick={onRotateLeft} type="button">
        <RotateCcw size={16} />
      </ViewBtn>
      <ViewBtn aria-label="Rotate right" onClick={onRotateRight} type="button">
        <RotateCw size={16} />
      </ViewBtn>
      <ViewBtn
        aria-disabled={!canZoomOut}
        aria-label="Zoom out"
        onClick={canZoomOut ? onZoomOut : undefined}
        type="button"
      >
        <ZoomOut size={16} />
      </ViewBtn>
      <ViewBtn
        aria-disabled={!canZoomIn}
        aria-label="Zoom in"
        onClick={canZoomIn ? onZoomIn : undefined}
        type="button"
      >
        <ZoomIn size={16} />
      </ViewBtn>
    </ViewBar>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function TreeView({
  tree,
  gardenFrame = null,
  onNavigateToShop,
}: {
  tree: BonsaiTree;
  /**
   * Where this tree stands in the garden, measured as it was opened. Without
   * one the tend view shows the whole scene.
   */
  gardenFrame?: TreeFrame | null;
  onNavigateToShop: (itemId: string) => void;
}) {
  const { state } = useBonsai();
  const hasWateringCan = state.inventory.ownedToolIds.includes("watering-can");
  const [activeTool, setActiveTool] = useState<ActiveTool>(
    hasWateringCan ? "watering-can" : "pruning-shears",
  );
  const [viewAngle, setViewAngle] = useState(0);
  const [zoom, setZoom] = useState(1);

  const config = SPECIES_CONFIG[tree.speciesId];
  const isWateredToday = tree.lastWateredDay === tree.activeDaysCount;

  const handleSetTool = (tool: ActiveTool) => setActiveTool(tool);
  const handleRotateLeft = () => setViewAngle((a) => a - ROTATE_STEP);
  const handleRotateRight = () => setViewAngle((a) => a + ROTATE_STEP);
  const handleZoomOut = () => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP));
  const handleZoomIn = () => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP));
  const canZoomOut = zoom > ZOOM_MIN;
  const canZoomIn = zoom < ZOOM_MAX;

  return (
    <TreeViewWrapper>
      <TreeLabel>
        {config.emoji} {tree.name ?? config.label}
      </TreeLabel>

      <TreeToolBar
        activeTool={activeTool}
        onNavigateToShop={onNavigateToShop}
        onSetTool={handleSetTool}
      />

      <AccessoryBar>
        <PotDropdown onNavigateToShop={onNavigateToShop} tree={tree} />
        <StandDropdown onNavigateToShop={onNavigateToShop} tree={tree} />
        <FertiliserDropdown onNavigateToShop={onNavigateToShop} tree={tree} />
      </AccessoryBar>

      <ViewControlBar
        canZoomIn={canZoomIn}
        canZoomOut={canZoomOut}
        onRotateLeft={handleRotateLeft}
        onRotateRight={handleRotateRight}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
      />

      <WaterableSVGContainer
        activeTool={activeTool}
        gardenFrame={gardenFrame}
        tree={tree}
        viewAngle={viewAngle}
        zoom={zoom}
      />

      <WaterStatus data-watered={isWateredToday || undefined}>
        <Droplets aria-hidden="true" size={13} />
        {isWateredToday
          ? "Watered. It will grow on the next day you use the Energy Planner"
          : "Not watered today"}
      </WaterStatus>

      {activeTool === "watering-can" && !isWateredToday && (
        <Hint>Click the tree to water it</Hint>
      )}

      {activeTool === "pruning-shears" && tree.prunedBranches.length > 0 && (
        <Hint>
          {tree.prunedBranches.length} branch
          {tree.prunedBranches.length > 1 ? "es" : ""} regrowing…
        </Hint>
      )}

      {activeTool === "pruning-shears" &&
        tree.activeDaysCount >= 5 &&
        tree.prunedBranches.length === 0 && (
          <Hint>Click any branch to prune it</Hint>
        )}

      <ActiveFertiliserStatus tree={tree} />
    </TreeViewWrapper>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const TreeViewWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
`;

const TreeLabel = styled.h2`
  font-size: var(--text-lg);
  font-weight: 600;
  color: light-dark(var(--color-primary-700), var(--color-primary-400));
  margin: 0;
`;

const ToolBar = styled.div`
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: center;
`;

const AccessoryBar = styled.div`
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: center;
`;

const ViewBar = styled.div`
  display: flex;
  gap: 0.35rem;
  justify-content: center;
`;

const ViewBtn = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0.3rem;
  border-radius: var(--radius-md);
  border: 1.5px solid light-dark(#c8c0b4, #4a5060);
  background: transparent;
  color: light-dark(#6a6058, #a09888);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &:hover:not([aria-disabled="true"]) {
    background: light-dark(#f5f3f0, #2a3040);
  }

  /* aria-disabled rather than the disabled attribute: at min/max zoom the
     button stays focusable, so a keyboard user tabbing between the four
     controls doesn't get bumped out of the toolbar the moment they hit a
     limit. */
  &[aria-disabled="true"] {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const ToolBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 44px;
  padding: 0.35rem 0.8rem;
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  font-family: inherit;
  border: 1.5px solid light-dark(#c8c0b4, #4a5060);
  background: transparent;
  color: light-dark(#6a6058, #a09888);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &[data-active] {
    border-color: light-dark(#7a9e6a, #5a8a4a);
    background: light-dark(#f0f5ed, #1e3020);
    color: light-dark(#3a5a2a, #8ab870);
    font-weight: 600;
  }

  &:hover:not([data-active]) {
    background: light-dark(#f5f3f0, #2a3040);
  }
`;

const AccessoryBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.7rem;
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  font-family: inherit;
  border: 1.5px solid light-dark(#c8c0b4, #4a5060);
  background: transparent;
  color: light-dark(#6a6058, #a09888);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &[data-state="open"] {
    border-color: light-dark(#b89a50, #9a7a30);
    background: light-dark(#fdf5e0, #2a2010);
    color: light-dark(#7a5a10, #d4a840);
    font-weight: 600;
  }

  &:hover:not([data-state="open"]) {
    background: light-dark(#f5f3f0, #2a3040);
  }
`;

const LockedToolBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 44px;
  padding: 0.35rem 0.8rem;
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  font-family: inherit;
  border: 1.5px solid light-dark(#e0d8d0, #3a3f4a);
  background: transparent;
  color: var(--ink-quiet);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &:hover {
    background: light-dark(#f9f7f5, #242930);
    border-color: color-mix(in oklch, var(--color-points) 60%, transparent);
  }
`;

const ToolPrice = styled.span`
  display: flex;
  align-items: center;
  gap: 0.2rem;
  color: var(--color-points);
  font-weight: 600;
  margin-left: 0.15rem;
`;

const SVGContainer = styled.div`
  position: relative;
  overflow: hidden;
  width: 100%;
  border-radius: var(--radius-lg);
  padding: 1rem;
  border: 1px solid transparent;
`;

const ZoomWrapper = styled.div`
  /* GardenBackground fills its containing block via position:absolute +
     inset:0 — and a transform (our scale) makes this element that containing
     block, in place of SVGContainer. Without the margin/padding pair below,
     the background would size to this element's own (unpadded) box instead
     of bleeding into SVGContainer's 1rem padding as it used to, leaving a
     bare ring around the scene. The negative margin reclaims that 1rem so
     the background still bleeds to SVGContainer's edge; the matching padding
     re-applies it to normal-flow children (TreeSVGLayer) so the tree itself
     stays exactly where it was. */
  margin: -1rem;
  padding: 1rem;
  transition: transform 200ms ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/* The whole garden scene, sized and shifted by useBackdrop; until then (or
   with no garden to match) it simply fills the view. */
const Backdrop = styled.div`
  position: absolute;
  inset: 0;
`;

const breeze = keyframes`
  0%, 100% { transform: rotate(-0.6deg); }
  50%      { transform: rotate(0.6deg); }
`;

const TreeSVGLayer = styled.div`
  position: relative;
  transform-origin: 50% 92%;
  animation: ${breeze} 11s ease-in-out infinite;

  &[data-still] {
    animation: none;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;

    &[data-still] {
      animation: none;
    }
  }
`;

const WaterStatus = styled.div`
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: var(--text-sm);
  color: var(--ink-quiet);

  /* Keeps the drop its full size when the line wraps on a phone */
  & > svg {
    flex-shrink: 0;
  }

  &[data-watered] {
    color: light-dark(#4a7a3a, #6ab860);
  }
`;

const Hint = styled.p`
  font-size: var(--text-body);
  color: var(--ink-quiet);
  margin: 0;
  font-style: italic;
`;

// ─── Dropdown Styles ──────────────────────────────────────────────────────────

const slideDownAndFade = keyframes`
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
`;

const DropdownContent = styled(DropdownMenu.Content)`
  z-index: 60;
  min-width: 180px;
  background: light-dark(#f8f5f0, #252830);
  border: 1px solid light-dark(#d4c9b8, #3a3f4a);
  border-radius: var(--radius-md);
  padding: 0.35rem;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  animation: ${slideDownAndFade} 120ms ease-out;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const DropdownLabel = styled(DropdownMenu.Label)`
  font-size: var(--text-xs);
  font-weight: 600;
  color: light-dark(#7a6a58, #8a8898);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.25rem 0.5rem 0.3rem;
`;

const DropdownItem = styled(DropdownMenu.Item)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.4rem 0.6rem;
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  font-family: inherit;
  color: light-dark(#5a5048, #9a9888);
  cursor: pointer;
  outline: none;
  transition: background 0.1s;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &[data-active] {
    color: light-dark(#3a5a2a, #8ab870);
    font-weight: 600;
  }

  &[data-disabled] {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &[data-highlighted]:not([data-disabled]) {
    background: light-dark(#f0ece6, #2a2f3a);
    color: light-dark(#3a3028, #c0b8a8);
  }

  &[data-active][data-highlighted] {
    background: light-dark(#e8f0e4, #1e3020);
    color: light-dark(#3a5a2a, #8ab870);
  }
`;

const DropdownSeparator = styled(DropdownMenu.Separator)`
  height: 1px;
  background: light-dark(#e8e0d4, #343840);
  margin: 0.3rem 0;
`;

const EquippedTag = styled.span`
  font-size: var(--text-xs);
  color: light-dark(#5a8a4a, #7ab860);
  font-weight: 600;
  flex-shrink: 0;
`;

const UnavailableTag = styled.span`
  font-size: var(--text-xs);
  color: var(--ink-quiet);
  flex-shrink: 0;
`;

const FertiliserBtnInner = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
`;

const FertiliserEffect = styled.span`
  font-size: var(--text-xs);
  color: var(--ink-quiet);
`;

// ─── Fertiliser Status ────────────────────────────────────────────────────────

const FertiliserStatus = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  width: 100%;
`;

const FertiliserTag = styled.div`
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: var(--text-sm);
  padding: 0.3rem 0.6rem;
  border-radius: var(--radius-md);
  background: light-dark(#f8f5f0, #252830);
  border: 1px solid light-dark(#e0d8d0, #3a3f4a);
  color: light-dark(#6a6058, #9a9888);
`;

const YellowDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-points);
  flex-shrink: 0;
`;

const BlueDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #3b82f6;
  flex-shrink: 0;
`;
