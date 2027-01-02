"use client";

import { Coins, Droplets, Leaf, Lock, MousePointer2, Wind } from "lucide-react";
import { keyframes, styled } from "next-yak";
import type React from "react";
import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { AdvanceDayButton } from "@/components/bonsai/AdvanceDayButton";
import { GardenBackground } from "@/components/bonsai/GardenBackground";
import { GrowthFlourish } from "@/components/bonsai/GrowthFlourish";
import { StaticTreeSVG, WATER_CURSOR } from "@/components/bonsai/TreeSVG";
import {
  WaterSprinkles,
  type WaterSprinklesHandle,
} from "@/components/bonsai/WaterSprinkles";
import { SkeletonBox } from "@/components/Skeleton";
import { BACKGROUND_CONFIGS } from "@/lib/bonsai/backgroundConfigs";
import { SHOP_CATALOG } from "@/lib/bonsai/catalog";
import { useBonsai } from "@/lib/bonsai/context";
import { findOpenSpot } from "@/lib/bonsai/gardenSpots";
import type { GrowthEvent } from "@/lib/bonsai/growthEvents";
import type {
  BonsaiTree,
  GardenPosition,
  SpeciesId,
} from "@/lib/bonsai/schema";
import { DEFAULT_BACKGROUND_ID } from "@/lib/bonsai/schema";
import {
  playHoseSound,
  playPlantSound,
  playWaterSound,
} from "@/lib/bonsai/sounds";
import { SPECIES_CONFIG } from "@/lib/bonsai/speciesConfig";
import { computeTrunkHeight, VIEWBOX_HEIGHT } from "@/lib/bonsai/treeGenerator";
import { clamp, seededVal } from "@/lib/bonsai/treeGenerator.math";

// Trees positioned near an edge get clamped so they stay fully visible.
// The mini tree art (MiniSVGWrapper) is ~90px wide and the garden uses
// percentage coords, so we clamp x/y to keep the tree center away from the
// edges. (The tap target itself, MiniTreeContainer, is narrower — see there.)
const CLAMP_MIN = 8;
const CLAMP_MAX = 92;

/** How far one arrow key press moves a tree, in % of the garden. */
const KEY_STEP = 2;
const ARROW_KEYS: Record<string, GardenPosition> = {
  ArrowLeft: { x: -KEY_STEP, y: 0 },
  ArrowRight: { x: KEY_STEP, y: 0 },
  ArrowUp: { x: 0, y: -KEY_STEP },
  ArrowDown: { x: 0, y: KEY_STEP },
};

// ─── Mini Tree ────────────────────────────────────────────────────────────────

type GardenTool = "tend" | "move" | "water" | "hose";

const TOOL_PRICES = Object.fromEntries(
  SHOP_CATALOG.filter((i) => i.category === "tool").map((i) => [i.id, i.cost]),
);

const TOOL_HINTS: Record<GardenTool, string> = {
  tend: "Click to tend.",
  move: "Drag or use the arrow keys to move.",
  water: "Click to water.",
  hose: "Click to water every tree.",
};

interface MiniTreeProps {
  tree: BonsaiTree;
  isPlacing: boolean;
  gardenTool: GardenTool;
  gardenRef: RefObject<HTMLDivElement | null>;
  growth: GrowthEvent | null;
  arriving: boolean;
  onOpen: (tree: BonsaiTree) => void;
  onPositionChange: (treeId: string, pos: GardenPosition) => void;
  onWater: (tree: BonsaiTree) => void;
  onWaterAll: () => void;
}

function MiniTree({
  tree,
  isPlacing,
  gardenTool,
  gardenRef,
  growth,
  arriving,
  onOpen,
  onPositionChange,
  onWater,
  onWaterAll,
}: MiniTreeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const sprinklesRef = useRef<WaterSprinklesHandle>(null);

  // Planting removes the button that was pressed, so the new tree takes the
  // focus rather than leaving keyboard users at the top of the page.
  useEffect(() => {
    if (arriving) containerRef.current?.focus();
  }, [arriving]);

  const pos = tree.gardenPosition ?? { x: 50, y: 50 };
  const config = SPECIES_CONFIG[tree.speciesId];

  // Compute glow ellipse size proportional to the tree's current trunk height.
  // trunkBaseY = VIEWBOX_HEIGHT - 30 = 270; trunkTopY = trunkBaseY - trunkHeight.
  // We add a small pad so the glow extends slightly beyond the trunk tip.
  const trunkBaseY = VIEWBOX_HEIGHT - 30;
  const trunkHeight = computeTrunkHeight(tree.activeDaysCount, config, tree.id);
  const glowPad = 30; // extra SVG units above trunk tip
  const glowHeightSvg = Math.max(trunkHeight + glowPad, 40);
  const glowH = `${Math.round((glowHeightSvg / VIEWBOX_HEIGHT) * 100)}%`;
  // Centre of the ellipse at the trunk top — canopy spreads above this point
  const glowCentreSvg = trunkBaseY - trunkHeight;
  const glowY = `${Math.round((glowCentreSvg / VIEWBOX_HEIGHT) * 100)}%`;
  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (isPlacing) return;
      e.stopPropagation();
      // Water acts on press, not release. Waiting for pointerup put the whole
      // press duration (~120ms) between the tap and any feedback. Leaving
      // dragState unset makes handlePointerUp a no-op, and ignoring secondary
      // pointers stops a second finger on the same tree firing it again.
      if (gardenTool === "water") {
        if (!e.isPrimary) return;
        onWater(tree);
        const rect = e.currentTarget.getBoundingClientRect();
        sprinklesRef.current?.start(
          e.clientX - rect.left,
          e.clientY - rect.top,
        );
        return;
      }
      dragState.current = {
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
      };
      // Only capture the pointer in move mode — tend doesn't drag
      if (gardenTool === "move") {
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      }
    },
    [isPlacing, gardenTool, onWater, tree],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: gardenRef is a stable ref object
  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (gardenTool === "water") {
        const rect = e.currentTarget.getBoundingClientRect();
        sprinklesRef.current?.move(e.clientX - rect.left, e.clientY - rect.top);
        return;
      }
      if (!(dragState.current && gardenRef.current) || gardenTool !== "move")
        return;
      const dx = e.clientX - dragState.current.startX;
      const dy = e.clientY - dragState.current.startY;
      if (!dragState.current.moved && Math.hypot(dx, dy) < 5) return;
      dragState.current.moved = true;

      const rect = gardenRef.current.getBoundingClientRect();
      const x = clamp(
        ((e.clientX - rect.left) / rect.width) * 100,
        CLAMP_MIN,
        CLAMP_MAX,
      );
      const y = clamp(
        ((e.clientY - rect.top) / rect.height) * 100,
        CLAMP_MIN,
        CLAMP_MAX,
      );
      onPositionChange(tree.id, { x, y });
    },
    [tree.id, onPositionChange, gardenTool],
  );

  const handlePointerUp = useCallback(
    (_e: ReactPointerEvent<HTMLDivElement>) => {
      // Water's sprinkle stream must stop even though dragState is never set
      // for that tool (see handlePointerDown), so this runs before the guard.
      sprinklesRef.current?.stop();
      if (!dragState.current) return;
      if (!dragState.current.moved) {
        if (gardenTool === "tend") onOpen(tree);
        // water: already fired on pointerdown
        // move and hose: click on individual tree does nothing (hose waters all)
      }
      dragState.current = null;
    },
    [tree, onOpen, gardenTool],
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (isPlacing) return;
    const step = gardenTool === "move" ? ARROW_KEYS[e.key] : undefined;
    if (step) {
      e.preventDefault();
      onPositionChange(tree.id, {
        x: clamp(pos.x + step.x, CLAMP_MIN, CLAMP_MAX),
        y: clamp(pos.y + step.y, CLAMP_MIN, CLAMP_MAX),
      });
      e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
      return;
    }
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (gardenTool === "tend") onOpen(tree);
    else if (gardenTool === "water") onWater(tree);
    else if (gardenTool === "hose") onWaterAll();
  };

  const displayName = tree.name ?? config.label;
  const label = `${displayName}, day ${tree.activeDaysCount}. ${TOOL_HINTS[gardenTool]}`;

  return (
    <MiniTreeContainer
      aria-label={label}
      onKeyDown={handleKeyDown}
      onPointerCancel={() => sprinklesRef.current?.stop()}
      onPointerDown={handlePointerDown}
      onPointerLeave={() => sprinklesRef.current?.stop()}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      ref={containerRef}
      role="button"
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        cursor:
          gardenTool === "water"
            ? WATER_CURSOR
            : gardenTool === "tend"
              ? "pointer"
              : undefined,
        pointerEvents: gardenTool === "hose" ? "none" : undefined,
      }}
      tabIndex={isPlacing ? -1 : 0}
    >
      <MiniSVGWrapper
        data-arriving={arriving || undefined}
        data-tree-art={tree.id}
        style={
          {
            "--glow-h": glowH,
            "--glow-y": glowY,
          } as React.CSSProperties
        }
      >
        {/* Inside the wrapper rather than around the whole tree, so the canopy
            leans on the breeze while the name tag and the button box you are
            aiming at stay exactly where they were. */}
        <Breeze
          style={
            {
              "--sway-period": `${9 + seededVal(tree.id, 1) * 5}s`,
              "--sway-offset": `${seededVal(tree.id, 2) * -14}s`,
            } as React.CSSProperties
          }
        >
          {/* StaticTreeSVG, not TreeSVG: the garden never passes `activeTool`, so
              TreeSVG's per-branch pruning hit targets are unreachable here — and
              doubly so under MiniSVGWrapper's `pointer-events: none`. Pruning
              happens in the tending modal. */}
          <GrowthFlourish event={growth} variant="mini">
            <StaticTreeSVG growing={growth !== null} tree={tree} />
          </GrowthFlourish>
        </Breeze>
      </MiniSVGWrapper>
      <TreeNameTag>
        {config.emoji} {displayName}
      </TreeNameTag>
      <WaterSprinkles ref={sprinklesRef} />
    </MiniTreeContainer>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

// `GardenToolbar` wraps, so the pill widths decide how many rows the toolbar
// occupies while loading. They match the locked tool buttons (Tend 86, Move 87,
// Water 130, Hose 145) — the wider of the two variants, and the one every
// visitor without a watering can gets — so the skeleton never reserves less
// room than the real toolbar needs. `bonsai.spec.ts` pins these against the
// rendered toolbar. The garden reuses the real `Garden` box, so its height is
// identical by construction.
const TOOL_PILL_WIDTHS = ["86px", "87px", "130px", "145px"];
const ADVANCE_DAY_PILL_WIDTH = "153px";

// role + aria-busy mirror DayPlannerSkeleton's named <section>: the
// placeholders are decorative, so the region is named rather than announced.
function GardenViewSkeleton({ demoMode }: { demoMode: boolean }) {
  return (
    <GardenWrapper aria-busy="true" aria-label="Loading garden…" role="region">
      <GardenToolbar>
        {TOOL_PILL_WIDTHS.map((width, i) => (
          <SkeletonBox
            $height="44px"
            $radius="6px"
            $width={width}
            // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders, order never changes
            key={i}
          />
        ))}
        {demoMode && (
          <PushedSkeletonPill
            $height="44px"
            $radius="6px"
            $width={ADVANCE_DAY_PILL_WIDTH}
          />
        )}
      </GardenToolbar>
      <Stage>
        <Garden>
          <SkeletonBox $height="100%" $radius="0" />
        </Garden>
      </Stage>
    </GardenWrapper>
  );
}

// ─── Arrivals ─────────────────────────────────────────────────────────────────

/** How long a newly planted tree takes to settle into the garden. */
const ARRIVAL_MS = 600;

/**
 * The id of a tree that was planted just now, or null.
 *
 * A tree cannot tell a first mount from an arrival on its own — every tree in
 * a saved garden mounts at once on load, and none of those was planted. So the
 * ids present at the first settled commit are taken as the garden that was
 * already there, and only what appears after that is an arrival.
 */
function useJustPlanted(trees: BonsaiTree[], isLoading: boolean) {
  const known = useRef<Set<string> | null>(null);
  const [justPlanted, setJustPlanted] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    const ids = new Set(trees.map((tree) => tree.id));
    const before = known.current;
    known.current = ids;
    if (before === null) return; // the saved garden, not an arrival
    const fresh = [...ids].find((id) => !before.has(id));
    if (fresh !== undefined) setJustPlanted(fresh);
  }, [trees, isLoading]);

  // Its own effect, keyed on the arrival rather than on the tree list. Sharing
  // the effect above would let any unrelated change within the window — a
  // watering, a drag, which both hand back a new trees array — cancel the
  // timer on the way past and leave the arrival flagged for good.
  useEffect(() => {
    if (justPlanted === null) return;
    const timer = setTimeout(() => setJustPlanted(null), ARRIVAL_MS);
    return () => clearTimeout(timer);
  }, [justPlanted]);

  return justPlanted;
}

// ─── Garden View ──────────────────────────────────────────────────────────────

interface GardenViewProps {
  /** The garden's scene box, which the page measures to line up the tend view. */
  gardenRef: RefObject<HTMLDivElement | null>;
  onOpenTree: (tree: BonsaiTree) => void;
  onNavigateToShop: (itemId: string) => void;
}

export function GardenView({
  gardenRef,
  onOpenTree,
  onNavigateToShop,
}: GardenViewProps) {
  const {
    state,
    isLoading,
    placingSpeciesId,
    cancelPlanting,
    confirmPlantAt,
    updateTreePosition,
    waterTree,
    demoMode,
    growthEvents,
  } = useBonsai();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [gardenTool, setGardenTool] = useState<GardenTool>("tend");
  const justPlanted = useJustPlanted(state.trees, isLoading);
  const ownedTools = state.inventory.ownedToolIds;
  const bgId = state.inventory.equippedBackgroundId ?? DEFAULT_BACKGROUND_ID;
  const bgConfig = BACKGROUND_CONFIGS[bgId];
  const hasWateringCan = ownedTools.includes("watering-can");
  const hasGardenHose = ownedTools.includes("garden-hose");

  const isPlacing = placingSpeciesId !== null;

  // "Place in garden" sits below the garden, so starting to place moves the
  // focus up to where the choice is made, and cancelling gives it back.
  const pickSpotRef = useRef<HTMLButtonElement>(null);
  const placeOpenerRef = useRef<Element | null>(null);
  useLayoutEffect(() => {
    if (!isPlacing) return;
    placeOpenerRef.current = document.activeElement;
    pickSpotRef.current?.focus();
  }, [isPlacing]);

  const handleCancelPlanting = () => {
    cancelPlanting();
    if (placeOpenerRef.current instanceof HTMLElement)
      placeOpenerRef.current.focus();
  };

  const plantAt = useCallback(
    (speciesId: SpeciesId, position: GardenPosition) => {
      confirmPlantAt(speciesId, position);
      playPlantSound(speciesId);
    },
    [confirmPlantAt],
  );

  const waterAll = useCallback(() => {
    for (const tree of state.trees) waterTree(tree.id);
    playHoseSound(state.trees.map((tree) => tree.speciesId));
  }, [state.trees, waterTree]);

  const handleGardenClick = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (placingSpeciesId) {
        // Releasing on Cancel or "Pick a spot for me" isn't choosing that spot
        if (e.target instanceof Element && e.target.closest("button")) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = clamp(
          ((e.clientX - rect.left) / rect.width) * 100,
          CLAMP_MIN,
          CLAMP_MAX,
        );
        const y = clamp(
          ((e.clientY - rect.top) / rect.height) * 100,
          CLAMP_MIN,
          CLAMP_MAX,
        );
        plantAt(placingSpeciesId, { x, y });
        return;
      }
      if (gardenTool === "hose") waterAll();
    },
    [placingSpeciesId, plantAt, gardenTool, waterAll],
  );

  const handleWater = useCallback(
    (tree: BonsaiTree) => {
      waterTree(tree.id);
      playWaterSound(tree.speciesId);
    },
    [waterTree],
  );

  // Open on the middle of the garden, where the scenes are composed and new
  // trees land; on a phone the rest is a swipe either side.
  useEffect(() => {
    const stage = stageRef.current;
    if (isLoading || !stage) return;
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
  }, [isLoading]);

  if (isLoading) return <GardenViewSkeleton demoMode={demoMode} />;

  return (
    <GardenWrapper>
      <GardenToolbar>
        <ToolBtn
          aria-pressed={gardenTool === "tend"}
          data-active={gardenTool === "tend" || undefined}
          onClick={() => setGardenTool("tend")}
          title="Tend trees"
          type="button"
        >
          <Leaf size={15} />
          Tend
        </ToolBtn>
        <ToolBtn
          aria-pressed={gardenTool === "move"}
          data-active={gardenTool === "move" || undefined}
          onClick={() => setGardenTool("move")}
          title="Move trees"
          type="button"
        >
          <MousePointer2 size={15} />
          Move
        </ToolBtn>
        {hasWateringCan ? (
          <ToolBtn
            aria-pressed={gardenTool === "water"}
            data-active={gardenTool === "water" || undefined}
            onClick={() => setGardenTool("water")}
            title="Water trees"
            type="button"
          >
            <Droplets size={15} />
            Water
          </ToolBtn>
        ) : (
          <LockedToolBtn
            onClick={() => onNavigateToShop("watering-can")}
            title="Watering Can (locked)"
            type="button"
          >
            <Lock size={13} />
            Water
            <ToolPrice>
              <Coins size={12} />
              {TOOL_PRICES["watering-can"]}
            </ToolPrice>
          </LockedToolBtn>
        )}
        {hasGardenHose ? (
          <ToolBtn
            aria-pressed={gardenTool === "hose"}
            data-active={gardenTool === "hose" || undefined}
            onClick={() => setGardenTool("hose")}
            title="Garden Hose — water all trees"
            type="button"
          >
            <Wind size={15} />
            Hose
          </ToolBtn>
        ) : (
          <LockedToolBtn
            onClick={() => onNavigateToShop("garden-hose")}
            title="Garden Hose (locked)"
            type="button"
          >
            <Lock size={13} />
            Hose
            <ToolPrice>
              <Coins size={12} />
              {TOOL_PRICES["garden-hose"]}
            </ToolPrice>
          </LockedToolBtn>
        )}
        {demoMode && <PushedAdvanceDay />}
      </GardenToolbar>
      <Stage ref={stageRef}>
        <Garden
          data-placing={isPlacing || undefined}
          onPointerUp={
            isPlacing || gardenTool === "hose" ? handleGardenClick : undefined
          }
          ref={gardenRef}
          style={{
            borderColor: bgConfig.borderColor,
            cursor: isPlacing ? "crosshair" : undefined,
          }}
        >
          <GardenBackground backgroundId={bgId} />
          {state.trees.length === 0 && !isPlacing && (
            <EmptyGarden>
              <EmptyEmoji aria-hidden="true">🪴</EmptyEmoji>
              <p>
                Your garden is empty. Buy a seed from the shop to get started!
              </p>
            </EmptyGarden>
          )}

          {state.trees.map((tree) => (
            <MiniTree
              arriving={tree.id === justPlanted}
              gardenRef={gardenRef}
              gardenTool={gardenTool}
              growth={growthEvents.find((e) => e.treeId === tree.id) ?? null}
              isPlacing={isPlacing}
              key={tree.id}
              onOpen={onOpenTree}
              onPositionChange={updateTreePosition}
              onWater={handleWater}
              onWaterAll={waterAll}
              tree={tree}
            />
          ))}

          {isPlacing && placingSpeciesId && (
            <PlacementOverlay
              onKeyDown={(e) => {
                if (e.key === "Escape") handleCancelPlanting();
              }}
            >
              <PlacementHint>
                {SPECIES_CONFIG[placingSpeciesId].emoji} Click anywhere to place
                your {SPECIES_CONFIG[placingSpeciesId].label}
              </PlacementHint>
              <PlacementActions>
                <PlacementButton
                  onClick={() =>
                    plantAt(placingSpeciesId, findOpenSpot(state.trees))
                  }
                  ref={pickSpotRef}
                  type="button"
                >
                  Pick a spot for me
                </PlacementButton>
                <PlacementButton onClick={handleCancelPlanting} type="button">
                  Cancel
                </PlacementButton>
              </PlacementActions>
            </PlacementOverlay>
          )}
        </Garden>
      </Stage>
    </GardenWrapper>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const GardenWrapper = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const GardenToolbar = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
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

const PushedAdvanceDay = styled(AdvanceDayButton)`
  margin-left: auto;
`;

const PushedSkeletonPill = styled(SkeletonBox)`
  margin-left: auto;
`;

/**
 * Runs edge to edge across the viewport, out of the page's reading column, and
 * scrolls sideways when the garden is wider than the screen. `html` clips
 * sideways overflow, so the 100vw here never adds a page scrollbar.
 */
const Stage = styled.div`
  width: 100vw;
  margin-inline: calc(50% - 50vw);
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
`;

/*
 * The scenes are painted at 2:1, so the garden is never narrower than that:
 * on a phone it keeps its whole scene and scrolls, rather than being cropped
 * to a sliver of it. Wider screens stretch it to the edges and trim a little
 * sky and ground instead. The height grows with the screen so the extra
 * width is room for more trees rather than a letterbox.
 */
const Garden = styled.div`
  --garden-height: clamp(440px, 45vw, 640px);
  position: relative;
  width: 100%;
  min-width: calc(var(--garden-height) * 2);
  height: var(--garden-height);
  border-block: 2px solid transparent;
  overflow: hidden;
  user-select: none;

  &[data-placing] {
    border-block-style: dashed;
  }
`;

const MiniTreeContainer = styled.div`
  position: absolute;
  /* Narrower than the 90px artwork it wraps (see MiniSVGWrapper): the art
     overflows this box symmetrically via align-items: center below, so the
     tap target shrinks without shrinking the tree itself. Seven of these in
     a small mobile garden made the full 90px+ boxes overlap enough that
     presses landed on the wrong tree. */
  width: 56px;
  transform: translate(-50%, -80%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  cursor: grab;
  touch-action: none;
  border-radius: var(--radius-md);
  padding: 4px;
  transition: filter 150ms ease;
  /* Mobile browsers flash a highlight over the whole tap target on press;
     the size mismatch with the (smaller) tap target above is exactly the
     "hit boxes light up blue and look too big" complaint. Press feedback
     already comes from the :active brightness filter below. */
  -webkit-tap-highlight-color: transparent;
  /* Each tree gets its own compositor layer. A mature garden is tens of
     thousands of SVG nodes, and without this they share the page layer — so
     any repaint anywhere (the soil darkening on water, the nav menu opening)
     re-rasters every tree and drops frames. Permanent, not hover-scoped:
     the point is that the layer already exists when the repaint arrives.
     Promoted on filter because that is the property this element animates. */
  will-change: filter;

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  &:hover {
    filter: brightness(1.08);
  }

  /* Must stay after :hover — equal specificity, so source order decides which
     filter wins while a hovering pointer is pressed. Press feedback lands on
     the same frame as the pointerdown (no transition in), and eases back out. */
  &:active {
    cursor: grabbing;
    filter: brightness(1.15);
    transition: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/*
 * A degree and a half, over nine to fourteen seconds, pivoting on the pot.
 * Small enough that nobody watching a single tree would call it movement, and
 * enough that a garden of them is never quite still. Each tree gets its own
 * period and a negative delay that starts it mid-cycle, so they never fall
 * into step and the garden does not pulse.
 */
const breeze = keyframes`
  0%, 100% { transform: rotate(-0.75deg); }
  50%      { transform: rotate(0.75deg); }
`;

const Breeze = styled.div`
  transform-origin: 50% 92%;
  animation: ${breeze} var(--sway-period) var(--sway-offset) ease-in-out
    infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* Pressed into the soil and unfurling, rather than blinking into existence. */
const arrive = keyframes`
  from { opacity: 0; transform: scale(0.35, 0.2); }
  to   { opacity: 1; transform: scale(1, 1); }
`;

const MiniSVGWrapper = styled.div`
  width: 90px;
  pointer-events: none;
  background: radial-gradient(
    ellipse 40% var(--glow-h) at 50% var(--glow-y),
    light-dark(transparent, rgba(220, 255, 200, 0.22)) 0%,
    transparent 100%
  );

  &[data-arriving] {
    transform-origin: 50% 92%;
    animation: ${arrive} ${ARRIVAL_MS}ms var(--ease-out) both;
  }

  @media (prefers-reduced-motion: reduce) {
    &[data-arriving] {
      animation: none;
    }
  }
`;

const TreeNameTag = styled.span`
  font-size: var(--text-xs);
  font-weight: 600;
  color: light-dark(#2a4a1a, #a0c880);
  background: light-dark(rgba(255, 255, 255, 0.7), rgba(0, 0, 0, 0.5));
  padding: 1px 6px;
  border-radius: var(--radius-sm);
  /* Capped to the art's own width (MiniSVGWrapper, 90px) rather than left to
     grow with the name: MiniTreeContainer no longer sizes itself to its
     widest child (see the tap-target width above), so an uncapped long name
     — a species like "Cherry Blossom", or any custom tree.name — would
     overflow into a neighbouring tree in a dense garden instead of being
     bounded by the container the way it used to be. */
  max-width: 90px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
`;

const PlacementOverlay = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  background: light-dark(rgba(255, 255, 255, 0.15), rgba(0, 0, 0, 0.25));
  pointer-events: none;
`;

const PlacementHint = styled.p`
  font-size: var(--text-body);
  font-weight: 600;
  color: light-dark(#2a4a1a, #a0c880);
  background: light-dark(rgba(255, 255, 255, 0.85), rgba(0, 0, 0, 0.7));
  padding: 0.5rem 1.25rem;
  border-radius: var(--radius-md);
  margin: 0;
`;

const PlacementActions = styled.div`
  display: flex;
  gap: var(--space-2);
`;

const PlacementButton = styled.button`
  pointer-events: all;
  min-height: 44px;
  background: light-dark(var(--surface), var(--color-grey-800));
  border: 1px solid var(--edge);
  border-radius: var(--radius-md);
  color: var(--ink-muted);
  cursor: pointer;
  font-size: var(--text-md);
  padding: 0.35rem 1rem;

  &:hover {
    background: light-dark(var(--color-grey-100), var(--color-grey-700));
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
`;

const EmptyGarden = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  color: light-dark(#3a6a2a, #7ab860);
  text-align: center;
  padding: 2rem;
  font-size: var(--text-body);
`;

const EmptyEmoji = styled.span`
  font-size: 3rem; /* theme-static: an emoji as a picture */
`;
