"use client";

import { keyframes, styled } from "next-yak";
import { AnimalArt } from "@/components/meadowmere/ValeArt/AnimalArt";
import { FarmerSVG } from "@/components/meadowmere/ValeArt/FarmerSVG";
import {
  CatArt,
  CottageArt,
  KeepsakeArt,
  PlotArt,
  SiteArt,
  StallArt,
} from "@/components/meadowmere/ValeArt/FeatureArt";
import { OtterArt } from "@/components/meadowmere/ValeArt/RiverArt";
import { TerrainLayer } from "@/components/meadowmere/ValeArt/TerrainLayer";
import { ValeMagic } from "@/components/meadowmere/ValeArt/ValeMagic";
import { canCollect } from "@/lib/meadowmere/animalsModule";
import { growthStageOf } from "@/lib/meadowmere/farmingModule";
import { interactionFor } from "@/lib/meadowmere/interaction";
import type { FarmerPose } from "@/lib/meadowmere/movement";
import { STEP_MS } from "@/lib/meadowmere/movement";
import type { CropId, MeadowmereState } from "@/lib/meadowmere/schema";
import type { Feature } from "@/lib/meadowmere/valeMap";
import {
  fallowPlotTiles,
  TILE_SIZE,
  VALE_HEIGHT,
  VALE_WIDTH,
  valeFeatures,
} from "@/lib/meadowmere/valeMap";
import { ActionBurst, type TouchKind } from "./ActionBurst";

/**
 * The Vale, drawn. Everything visible is derived from game state and the
 * farmer's pose — the scene holds no state of its own.
 *
 * Each feature carries a real, transparent button laid over its tile, so the
 * map is reachable by pointer and by Tab as well as by walking. Activating one
 * is the same event either way: the world walks the farmer there and acts.
 */

const SCENE_WIDTH = VALE_WIDTH * TILE_SIZE;
const SCENE_HEIGHT = VALE_HEIGHT * TILE_SIZE;

/** Percentage geometry for a tile, so hotspots track the SVG as it scales. */
function tileBox(x: number, y: number) {
  return {
    left: `${(x / VALE_WIDTH) * 100}%`,
    top: `${(y / VALE_HEIGHT) * 100}%`,
    width: `${(1 / VALE_WIDTH) * 100}%`,
    height: `${(1 / VALE_HEIGHT) * 100}%`,
  };
}

/**
 * Which of the two settles this tile should be playing, or undefined for a
 * tile nothing has just happened to. Consecutive actions alternate, so acting
 * on the same tile twice changes the animation's name and it plays again.
 */
function settleTurn(
  settling: boolean,
  touched: Touched | null,
): "odd" | "even" | undefined {
  if (!settling || touched === null) return undefined;
  return touched.tick % 2 === 0 ? "even" : "odd";
}

/**
 * The top of a tile, at its centre. A haul note is wider than the tile it rose
 * from, so it is centred on the tile rather than boxed into it.
 */
function tileTop(x: number, y: number) {
  return {
    left: `${((x + 0.5) / VALE_WIDTH) * 100}%`,
    top: `${(y / VALE_HEIGHT) * 100}%`,
  };
}

/** The middle of a tile, where a burst is thrown from. */
function tileCentre(x: number, y: number) {
  return {
    left: `${((x + 0.5) / VALE_WIDTH) * 100}%`,
    top: `${((y + 0.4) / VALE_HEIGHT) * 100}%`,
  };
}

function FeatureBody({
  feature,
  state,
  today,
}: {
  feature: Feature;
  state: MeadowmereState;
  today: string;
  // Annotated so a new Feature kind fails the build here rather than silently
  // rendering nothing.
}): React.JSX.Element {
  switch (feature.kind) {
    case "plot": {
      const { planting } = state.plots[feature.index];
      return (
        <PlotArt
          cropId={planting?.cropId ?? null}
          plotIndex={feature.index}
          stage={planting ? growthStageOf(planting, today) : null}
          wateredToday={planting?.lastWateredDate === today}
        />
      );
    }
    case "site":
      return (
        <SiteArt
          locked={!state.unlockedSiteIds.includes(feature.siteId)}
          siteId={feature.siteId}
        />
      );
    case "cottage":
      return <CottageArt neighbourId={feature.neighbourId} />;
    case "stall":
      return <StallArt />;
    case "cat":
      return <CatArt />;
    case "otter":
      return <OtterArt />;
    case "animal":
      return (
        <AnimalArt
          animalId={feature.animalId}
          ready={canCollect(state, feature.animalId, today)}
        />
      );
    case "keepsake":
      return <KeepsakeArt keepsakeId={feature.keepsakeId} />;
  }
}

/**
 * What the farmer just came away with, rising off the tile it came from. The
 * larder and the live region both say it too, but neither is on screen at the
 * moment of the harvest — this is the only place the payoff and the thing that
 * paid it are in the same spot.
 */
export interface Haul {
  x: number;
  y: number;
  glyph: string;
  /** "+3", already counted. */
  amount: string;
  /**
   * Changes with every haul. Two trips to the same hedgerow are the same tile
   * and the same material, so only this makes the note play a second time.
   */
  tick: number;
}

/** Where the last action landed, and which one it was. */
export interface Touched {
  x: number;
  y: number;
  /** What was done there, which picks the burst it throws off. */
  kind: TouchKind;
  /** Watering the same bed twice over is two actions on one tile. */
  tick: number;
}

export interface ValeSceneProps {
  state: MeadowmereState;
  pose: FarmerPose;
  walking: boolean;
  selectedCropId: CropId | null;
  today: string;
  /** The most recent haul, or null before the first one of the session. */
  haul: Haul | null;
  /**
   * The tile the last action changed something on, and when. Null on a page
   * load, where every bed is simply already in the state it is in — a valley
   * that pops itself into existence is a page-load sequence, not feedback.
   */
  touched: Touched | null;
  /** Fired by clicking or activating a feature's button. */
  onActivateFeature: (feature: Feature) => void;
  /**
   * The feature focus has landed on, or null when it leaves the map. A
   * hotspot's label is invisible by design, so this is how a sighted player
   * learns what the tile they have tabbed to — or just tapped — would do. The
   * feature is passed rather than its interaction so the world re-reads it
   * against current state: tapping a plot sows into it, and the prompt must
   * move on to watering rather than sitting on the label it was tapped under.
   */
  onFocusFeature: (feature: Feature | null) => void;
}

export function ValeScene({
  state,
  pose,
  walking,
  selectedCropId,
  today,
  haul,
  touched,
  onActivateFeature,
  onFocusFeature,
}: ValeSceneProps) {
  const features = valeFeatures(state);
  // Painted back to front, so a cottage roof overlaps the grass behind it.
  const sorted = [...features].sort((a, b) => a.y - b.y);

  return (
    <Stage>
      <Canvas
        aria-hidden
        preserveAspectRatio="xMidYMid meet"
        viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
      >
        <TerrainLayer />
        {fallowPlotTiles(state).map((tile) => (
          <g
            key={`fallow-${tile.x}-${tile.y}`}
            transform={`translate(${tile.x * TILE_SIZE} ${tile.y * TILE_SIZE})`}
          >
            <rect
              fill="var(--vale-fallow)"
              height="22"
              rx="3"
              width="24"
              x="4"
              y="6"
            />
          </g>
        ))}
        {sorted.map((feature) => {
          const settling =
            touched !== null &&
            touched.x === feature.x &&
            touched.y === feature.y;
          return (
            <g
              key={`${feature.kind}-${feature.x}-${feature.y}`}
              transform={`translate(${feature.x * TILE_SIZE} ${feature.y * TILE_SIZE})`}
            >
              {/* Two settles taking it in turns, rather than a key. An
                  animation only replays from the start when its name changes,
                  and a second action on the same tile — sowing a bed then
                  watering it, or petting the cat twice — has to play again.
                  Remounting on a key would do that, but it would also restart
                  every loop underneath: petting the cat would reset the tail
                  flick it was meant to celebrate, and buy six seconds of a
                  dead-still tail. */}
              <Settle data-settling={settleTurn(settling, touched)}>
                <FeatureBody feature={feature} state={state} today={today} />
              </Settle>
            </g>
          );
        })}

        <ValeMagic />

        {/*
          Drawn last, so the farmer is never hidden by scenery. Positioned with
          a CSS transform rather than the transform attribute so a step can be
          eased; the node keeps its place in the tree, so the transition
          survives every move. The duration is set here rather than in the
          template so it cannot drift from the timer the world steps on.
        */}
        <Farmer
          style={{
            transform: `translate(${pose.x * TILE_SIZE}px, ${pose.y * TILE_SIZE - 6}px)`,
            transitionDuration: `${STEP_MS}ms`,
          }}
        >
          <FarmerSVG facing={pose.facing} walking={walking} />
        </Farmer>
      </Canvas>

      <Hotspots>
        {features.map((feature) => {
          const interaction = interactionFor(
            state,
            feature,
            selectedCropId,
            today,
          );
          return (
            <Hotspot
              key={`${feature.kind}-${feature.x}-${feature.y}`}
              onBlur={() => onFocusFeature(null)}
              onClick={() => onActivateFeature(feature)}
              onFocus={() => onFocusFeature(feature)}
              style={tileBox(feature.x, feature.y)}
              type="button"
            >
              {interaction.label}
            </Hotspot>
          );
        })}
      </Hotspots>

      {/* Keyed on the tick so a second trip to the same place replays rather
          than leaving the first note sitting there. Silent: the world already
          announces every haul, and a note that rises and goes has nothing to
          add for anyone who isn't watching it. */}
      {/* Keyed on the tick for the same reason as the haul note: a second
          go at the same tile throws a fresh burst. The two count separately,
          so each says which it is: they are siblings, and share numbers. */}
      {touched !== null && (
        <ActionBurst
          key={`burst-${touched.tick}`}
          kind={touched.kind}
          style={tileCentre(touched.x, touched.y)}
        />
      )}

      {haul !== null && (
        <HaulNote
          aria-hidden
          key={`haul-${haul.tick}`}
          style={tileTop(haul.x, haul.y)}
        >
          <span>{haul.glyph}</span> {haul.amount}
        </HaulNote>
      )}
    </Stage>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const Stage = styled.div`
  position: relative;
  width: 100%;
  /* The grid is 22 tiles by 12 — kept in step by valeMap.test.ts. */
  aspect-ratio: 11 / 6;

  /* One palette for every shape in the scene, so the valley shifts to dusk in
     dark mode without a second set of drawings. */
  --vale-grass: light-dark(#93c26d, #46653f);
  --vale-grass-alt: light-dark(#7fb35c, #3a5636);
  --vale-path: light-dark(#dcc79f, #6f6047);
  --vale-path-grit: light-dark(#c8ae82, #5d5039);
  --vale-water: light-dark(#7ec8e3, #2d566d);
  --vale-water-glint: light-dark(#b6e4f2, #47788f);
  --vale-hedge: light-dark(#3f7a3d, #24422a);
  --vale-hedge-lit: light-dark(#519349, #2e5433);
  --vale-rock: light-dark(#a8a49c, #565349);
  --vale-rock-lit: light-dark(#c2beb5, #6a665c);
  --vale-soil: light-dark(#9b7350, #4f3a29);
  --vale-soil-dark: light-dark(#7a5739, #3a2a1d);
  --vale-fallow: light-dark(#8aab68, #3d5738);
  --vale-wet: light-dark(#bfe6f5, #8fc4d8);

  /* Buildings get their own dusk values rather than staying daylight-bright
     against a darkened valley. The farmer keeps fixed colours: the one thing
     that should never recede is the character you are steering. */
  --vale-farmhouse-wall: light-dark(#d8c39c, #7b6a4e);
  --vale-farmhouse-roof: light-dark(#a9553f, #6d3628);
  --vale-farmhouse-roof-lit: light-dark(#bd6349, #7d4231);
  --vale-window: light-dark(#8fc4d8, #d9b25a);
  --vale-door: light-dark(#6d4c41, #47301f);
  --vale-chimney: light-dark(#8a7f6d, #5b5346);
  /* Woodsmoke reads pale against the daytime valley and warm against the dusk
     one, the same way the lit windows do. */
  --vale-smoke: light-dark(#f4f1ea, #b6a88f);

  --vale-nessa-wall: light-dark(#e0cfae, #82755c);
  --vale-nessa-roof: light-dark(#b5583f, #71382a);
  --vale-nessa-roof-lit: light-dark(#c96a4d, #874536);
  --vale-bram-wall: light-dark(#b58a5e, #6b5238);
  --vale-bram-roof: light-dark(#5f6f4a, #3c4730);
  --vale-bram-roof-lit: light-dark(#71835a, #4a5a3c);
  --vale-marigold-wall: light-dark(#dcd0e2, #766a80);
  --vale-marigold-roof: light-dark(#7a6a9c, #4c4265);
  --vale-marigold-roof-lit: light-dark(#8f7fb0, #5d5178);
  --vale-wren-wall: light-dark(#efe4cf, #857a66);
  --vale-wren-roof: light-dark(#4f7fa0, #33526a);
  --vale-wren-roof-lit: light-dark(#6493b3, #41657f);

  /* The cat keeps one set of colours in both themes, like the farmer. Ginger
     rather than anything darker: the cat only ever sits on the hedge or the
     rocks, and the whole point of the cat is being spotted there. */
  --vale-cat: #c8763c;
  --vale-cat-rim: #f7f0e2;
  --vale-cat-eye: #3a3128;

  --vale-stall-post: light-dark(#7a5a3a, #4e3a25);
  --vale-stall-counter: light-dark(#a9814f, #6b5233);
  --vale-stall-awning: light-dark(#c2703f, #7d4728);
  --vale-stall-cloth: light-dark(#f0e3c8, #9b917e);

  /* Foliage, the same reasoning as the buildings. Ripe crops keep their vivid
     catalog colours in both themes — a ready harvest is the thing the player
     is scanning the farm for. */
  --vale-leaf: light-dark(#5d9c4a, #3f6b36);
  --vale-leaf-dark: light-dark(#3f7a34, #2c5227);
  --vale-stem: light-dark(#4a8038, #34592a);
  --vale-bark: light-dark(#6b4a30, #45301f);
  --vale-canopy: light-dark(#2f6b3a, #1f4526);
  --vale-canopy-lit: light-dark(#3f7f46, #2a5730);
  --vale-reed: light-dark(#7fa650, #4f6a35);
  --vale-clay: light-dark(#b08968, #6f5642);
  --vale-clay-lit: light-dark(#c49a76, #806450);
  --vale-fen-water: light-dark(#5f8a7a, #2f4a42);
  --vale-mist: light-dark(#f4f1ea, #9aa6a2);
`;

/**
 * Eased rather than snapped, so an auto-walk reads as walking. The world drives
 * this one tile at a time and supplies the duration; the game state has already
 * moved on. Linear, because a step eased at both ends inside a run of steps
 * makes a steady walk stutter.
 */
const Farmer = styled.g`
  transition-property: transform;
  transition-timing-function: linear;

  @media (prefers-reduced-motion: reduce) {
    transition-property: none;
  }
`;

/* Takes the weight of whatever was just done to it, then settles. The tile's
   drawing changes under the player — soil darkens, a seed appears, a ripe bed
   empties — and this is what says it was them who did it. */
/* Identical twins on purpose: an animation restarts when its name changes, so
   two takes turns to give a repeated action somewhere to change to. */
const settleOdd = keyframes`
  0%   { transform: scale(1.12, 0.9) translateY(1.5px); }
  45%  { transform: scale(0.97, 1.03) translateY(-1px); }
  100% { transform: scale(1); }
`;

const settleEven = keyframes`
  0%   { transform: scale(1.12, 0.9) translateY(1.5px); }
  45%  { transform: scale(0.97, 1.03) translateY(-1px); }
  100% { transform: scale(1); }
`;

const Settle = styled.g`
  /* Squashes onto the ground it stands on, not about the middle of the tile. */
  transform-box: fill-box;
  transform-origin: 50% 100%;

  &[data-settling="odd"] {
    animation: ${settleOdd} 360ms var(--ease-out);
  }

  &[data-settling="even"] {
    animation: ${settleEven} 360ms var(--ease-out);
  }

  /* Matched on the attribute rather than the bare element: a media query adds
     no specificity, and a plain rule here would lose to the ones above it. */
  @media (prefers-reduced-motion: reduce) {
    &[data-settling] {
      animation: none;
    }
  }
`;

const Canvas = styled.svg`
  display: block;
  width: 100%;
  height: 100%;
`;

const Hotspots = styled.div`
  position: absolute;
  inset: 0;
`;

/**
 * Rises off the tile and goes. Longer than a feedback transition because it is
 * not holding anything up: nothing waits on it, and a payoff that has to be
 * caught in 200ms isn't one.
 */
const haulRise = keyframes`
  0%   { opacity: 0; transform: translate(-50%, 6px) scale(0.9); }
  16%  { opacity: 1; transform: translate(-50%, -6px) scale(1); }
  65%  { opacity: 1; }
  100% { opacity: 0; transform: translate(-50%, -34px) scale(1); }
`;

const HaulNote = styled.span`
  position: absolute;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.1rem 0.5rem;
  border-radius: var(--radius-round);
  font-size: var(--text-sm);
  font-weight: 700;
  white-space: nowrap;
  pointer-events: none;
  background: light-dark(rgb(255 255 255 / 0.92), rgb(23 23 23 / 0.92));
  color: light-dark(var(--color-orange-700), var(--color-orange-400));
  box-shadow: 0 1px 6px rgb(0 0 0 / 0.25);
  /* Centred on its tile even with the animation off, which is why this is here
     and not only in the keyframes. */
  transform: translateX(-50%);
  animation: ${haulRise} 1100ms var(--ease-out) both;

  /* Stilled rather than dropped. Without the float it simply sits over the tile
     until the next haul replaces it — which is the point: it is the only place
     the payoff and the thing that paid it are in the same spot, and taking it
     away would leave a reduced-motion player reading the larder above the fold
     to find out what they picked. */
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/**
 * Invisible until focused or hovered: the art already says what is there, so
 * the button only needs to announce itself to assistive tech and show where
 * keyboard focus has landed.
 */
const Hotspot = styled.button`
  position: absolute;
  /* The primary control of the game, tapped over and over on a phone — without
     this every tap waits out the double-tap-to-zoom delay. */
  touch-action: manipulation;
  padding: 0;
  background: none;
  border: 2px solid transparent;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 0;
  color: transparent;

  /* Guarded, or the highlight sticks to the last tile tapped on a touch screen
     — there is no pointer to move away and clear it. The active state below
     covers the tap itself, the only frame a touch screen has to confirm a hit. */
  @media (hover: hover) {
    &:hover {
      border-color: light-dark(rgb(255 255 255 / 0.75), rgb(255 255 255 / 0.5));
      background: rgb(255 255 255 / 0.12);
    }
  }

  &:active {
    border-color: light-dark(rgb(255 255 255 / 0.75), rgb(255 255 255 / 0.5));
    background: rgb(255 255 255 / 0.2);
  }

  &:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }
`;
