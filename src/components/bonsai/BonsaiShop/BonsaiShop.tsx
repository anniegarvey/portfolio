"use client";

import { styled } from "next-yak";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { GardenBackground } from "@/components/bonsai/GardenBackground";
import { Tab, TabList, TabPanel, Tabs } from "@/components/Tabs";
import { BACKGROUND_CONFIGS } from "@/lib/bonsai/backgroundConfigs";
import type { ShopCategory, ShopItem } from "@/lib/bonsai/catalog";
import { SHOP_CATALOG } from "@/lib/bonsai/catalog";
import { useBonsai } from "@/lib/bonsai/context";
import type {
  BackgroundId,
  PotId,
  ShopItemId,
  StandId,
} from "@/lib/bonsai/schema";
import {
  DEFAULT_BACKGROUND_ID,
  parsePotId,
  parseStandId,
} from "@/lib/bonsai/schema";
import { usePoints } from "@/lib/points/context";
import { PotBodySVG, PotRimSVG } from "../TreeSVG/PotSVG";
import { POT_CONFIGS } from "../TreeSVG/potConfigs";

const CATEGORIES: { value: ShopCategory; label: string }[] = [
  { value: "species", label: "Seeds" },
  { value: "tool", label: "Tools" },
  { value: "fertiliser", label: "Fertiliser" },
  { value: "pot", label: "Pots" },
  { value: "stand", label: "Stands" },
  { value: "background", label: "Backgrounds" },
];

// ─── Pot preview SVG ──────────────────────────────────────────────────────────

const PREVIEW_SIZE_SCALE: Record<string, number> = {
  small: 1,
  medium: 1.25,
  large: 1.5,
};

function PotShopPreview({ potId }: { potId: string }) {
  const { size, style } = parsePotId(potId as PotId);
  const cfg = POT_CONFIGS[style] ?? POT_CONFIGS["simple-clay"];
  const scale = PREVIEW_SIZE_SCALE[size] ?? 1;

  const scaledRimRx = Math.round(cfg.rimRx * scale);
  const scaledRimRy = Math.round(cfg.rimRy * scale);
  const height = Math.round(cfg.height * scale);

  const svgW = scaledRimRx * 2 + 10;
  const cx = svgW / 2;
  const rimY = scaledRimRy + 2;
  const botY = rimY + height;
  const viewH = botY + 5;

  // Same soil positioning as computePotGeometry in StaticTreeSVG
  const soilCY = rimY + 0.5;
  const soilRy = Math.max(1, scaledRimRy - 1);
  const soilRx = Math.round(cfg.bodyTopRx * scale) - 2;

  return (
    <svg
      aria-hidden="true"
      height={viewH}
      style={{ display: "block", margin: "0 auto" }}
      viewBox={`0 0 ${svgW} ${viewH}`}
      width={svgW}
    >
      <PotBodySVG cx={cx} potStyle={style} rimY={rimY} scale={scale} />
      <PotRimSVG cx={cx} potStyle={style} rimY={rimY} scale={scale} />
      <ellipse cx={cx} cy={soilCY} fill="#8a6030" rx={soilRx} ry={soilRy} />
    </svg>
  );
}

// ─── Stand preview SVG ────────────────────────────────────────────────────────

const STAND_PREVIEW_CONFIGS: Record<
  string,
  { color: string; topColor: string; height: number; rx: number }
> = {
  "bamboo-mat": { color: "#8a7840", topColor: "#b0986a", height: 3, rx: 18 },
  "wooden-stand": { color: "#7a5030", topColor: "#a07050", height: 9, rx: 17 },
  "carved-stone": { color: "#787870", topColor: "#9a9a90", height: 7, rx: 17 },
};

function StandShopPreview({ standId }: { standId: string }) {
  const { size, style } = parseStandId(standId as StandId);
  const v = STAND_PREVIEW_CONFIGS[style] ?? STAND_PREVIEW_CONFIGS["bamboo-mat"];
  const scale = PREVIEW_SIZE_SCALE[size] ?? 1;

  const rx = Math.round(v.rx * scale);
  const height = Math.round(v.height * scale);
  const svgW = rx * 2 + 10;
  const cx = svgW / 2;
  const topY = 4;
  const botY = topY + height;
  const viewH = botY + 5;

  if (style === "wooden-stand") {
    const platformH = Math.round(2 * scale);
    const legW = Math.round(4 * scale);
    const legH = height - platformH;
    return (
      <svg
        aria-hidden="true"
        height={viewH}
        style={{ display: "block", margin: "0 auto" }}
        viewBox={`0 0 ${svgW} ${viewH}`}
        width={svgW}
      >
        <rect
          fill={v.color}
          height={legH}
          rx={1}
          width={legW}
          x={cx - rx}
          y={topY + platformH}
        />
        <rect
          fill={v.color}
          height={legH}
          rx={1}
          width={legW}
          x={cx + rx - legW}
          y={topY + platformH}
        />
        <rect
          fill={v.color}
          height={platformH}
          width={rx * 2}
          x={cx - rx}
          y={topY}
        />
        <ellipse cx={cx} cy={topY} fill={v.topColor} rx={rx} ry={2} />
      </svg>
    );
  }

  if (style === "bamboo-mat") {
    return (
      <svg
        aria-hidden="true"
        height={viewH}
        style={{ display: "block", margin: "0 auto" }}
        viewBox={`0 0 ${svgW} ${viewH}`}
        width={svgW}
      >
        <rect
          fill={v.color}
          height={height}
          rx={1}
          width={rx * 2}
          x={cx - rx}
          y={topY}
        />
        <line
          stroke={v.topColor}
          strokeWidth={0.5}
          x1={cx - rx + 2}
          x2={cx + rx - 2}
          y1={topY + 1}
          y2={topY + 1}
        />
        <ellipse cx={cx} cy={topY} fill={v.topColor} rx={rx} ry={1.5} />
      </svg>
    );
  }

  // carved-stone
  return (
    <svg
      aria-hidden="true"
      height={viewH}
      style={{ display: "block", margin: "0 auto" }}
      viewBox={`0 0 ${svgW} ${viewH}`}
      width={svgW}
    >
      <rect
        fill={v.color}
        height={height}
        width={rx * 2}
        x={cx - rx}
        y={topY}
      />
      <ellipse cx={cx} cy={topY} fill={v.topColor} rx={rx} ry={2} />
      <ellipse cx={cx} cy={botY} fill="rgba(0,0,0,0.2)" rx={rx} ry={1.5} />
    </svg>
  );
}

// ─── Background preview ───────────────────────────────────────────────────────

function BackgroundShopPreview({
  backgroundId,
}: {
  backgroundId: BackgroundId;
}) {
  const cfg = BACKGROUND_CONFIGS[backgroundId];
  return (
    <BackgroundPreviewBox
      aria-hidden="true"
      style={{ borderColor: cfg.borderColor }}
    >
      <GardenBackground backgroundId={backgroundId} />
    </BackgroundPreviewBox>
  );
}

const BackgroundPreviewBox = styled.div`
  position: relative;
  overflow: hidden;
  width: 100%;
  height: 56px;
  border-radius: var(--radius-md);
  border: 1.5px solid transparent;
`;

// ─── Owned count hook ─────────────────────────────────────────────────────────

function useOwnedCount(itemId: ShopItemId, category: ShopCategory) {
  const { state } = useBonsai();
  const inv = state.inventory;
  switch (category) {
    case "species":
      return inv.ownedSpeciesIds.filter((id) => id === itemId).length;
    case "tool":
      return inv.ownedToolIds.filter((id) => id === itemId).length;
    case "fertiliser":
      return inv.ownedFertiliserIds.filter((id) => id === itemId).length;
    case "pot":
      return inv.ownedPotIds.filter((id) => id === itemId).length;
    case "stand":
      return inv.ownedStandIds.filter((id) => id === itemId).length;
    case "background":
      return inv.ownedBackgroundIds.filter((id) => id === itemId).length;
  }
}

function BackgroundCardActions({
  item,
  isOwned,
  isEquipped,
  canAfford,
  onBuy,
}: {
  item: ShopItem;
  isOwned: boolean;
  isEquipped: boolean;
  canAfford: boolean;
  onBuy: () => void;
}) {
  const { equipBackground } = useBonsai();
  if (isOwned) {
    return (
      <Button
        disabled={isEquipped}
        intent="primary"
        onClick={() => equipBackground(item.id as BackgroundId)}
        size="sm"
        variant="outline"
      >
        {isEquipped ? "Equipped" : "Equip"}
      </Button>
    );
  }
  return (
    <Button
      disabled={!canAfford}
      intent="primary"
      onClick={onBuy}
      size="sm"
      variant="outline"
    >
      Buy
    </Button>
  );
}

interface ShopFocusRequest {
  itemId: string;
}

function ShopCard({
  item,
  focusRequest,
}: {
  item: ShopItem;
  /** Set when a locked tool or an empty slot led here, to this item. */
  focusRequest?: ShopFocusRequest;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusRequest && cardRef.current) {
      cardRef.current.focus({ preventScroll: true });
      cardRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [focusRequest]);
  const { buyItem, state } = useBonsai();
  const { points } = usePoints();
  const [feedback, setFeedback] = useState<"insufficient" | null>(null);
  const ownedCount = useOwnedCount(item.id, item.category);

  const plantedCount =
    item.category === "species"
      ? state.trees.filter((t) => t.speciesId === item.id).length
      : 0;
  const totalOwned = ownedCount + plantedCount;
  const canAfford = points >= item.cost;

  const isBackground = item.category === "background";
  const isOwned = isBackground && ownedCount > 0;
  const isEquipped =
    isBackground &&
    (state.inventory.equippedBackgroundId ?? DEFAULT_BACKGROUND_ID) === item.id;

  const handleBuy = () => {
    const success = buyItem(item.id);
    if (!success) {
      setFeedback("insufficient");
      setTimeout(() => setFeedback(null), 2000);
    }
  };

  return (
    <Card
      aria-label={item.label}
      data-focused={focusRequest ? true : undefined}
      ref={cardRef}
      role="group"
      tabIndex={-1}
    >
      <CardHeader>
        <ItemName>{item.label}</ItemName>
        <Cost>
          <CoinDot />
          {item.cost}
        </Cost>
      </CardHeader>
      {item.category === "pot" && <PotShopPreview potId={item.id} />}
      {item.category === "stand" && <StandShopPreview standId={item.id} />}
      {item.category === "background" && (
        <BackgroundShopPreview backgroundId={item.id as BackgroundId} />
      )}
      <ItemDescription>{item.description}</ItemDescription>
      <CardFooter>
        {isBackground ? (
          <BackgroundCardActions
            canAfford={canAfford}
            isEquipped={isEquipped}
            isOwned={isOwned}
            item={item}
            onBuy={handleBuy}
          />
        ) : (
          <>
            {totalOwned > 0 && <OwnedBadge>Owned: {totalOwned}</OwnedBadge>}
            <Button
              disabled={!canAfford}
              intent="primary"
              onClick={handleBuy}
              size="sm"
              variant="outline"
            >
              Buy
            </Button>
          </>
        )}
      </CardFooter>
      {feedback === "insufficient" && (
        <FeedbackMsg aria-live="polite">Not enough points</FeedbackMsg>
      )}
    </Card>
  );
}

export function BonsaiShop({
  focusRequest,
}: {
  focusRequest?: ShopFocusRequest;
}) {
  const items = SHOP_CATALOG;
  const [activeCategory, setActiveCategory] = useState<ShopCategory>("species");

  useEffect(() => {
    if (!focusRequest) return;
    const item = SHOP_CATALOG.find((i) => i.id === focusRequest.itemId);
    setActiveCategory(item?.category ?? "species");
  }, [focusRequest]);

  return (
    <Tabs
      onValueChange={(v) => setActiveCategory(v as ShopCategory)}
      value={activeCategory}
    >
      <TabList aria-label="Shop categories">
        {CATEGORIES.map(({ value, label }) => (
          <Tab key={value} value={value}>
            {label}
          </Tab>
        ))}
      </TabList>

      {CATEGORIES.map(({ value }) => (
        <TabPanel key={value} value={value}>
          <ShopGrid>
            {items
              .filter((item) => item.category === value)
              .map((item) => (
                <ShopCard
                  focusRequest={
                    focusRequest?.itemId === item.id ? focusRequest : undefined
                  }
                  item={item}
                  key={item.id}
                />
              ))}
          </ShopGrid>
        </TabPanel>
      ))}
    </Tabs>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const ShopGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 0.75rem;
`;

const Card = styled.div`
  background: light-dark(var(--color-grey-50), var(--color-grey-900));
  border: 1px solid var(--divider);
  border-radius: var(--radius-lg);
  padding: 0.875rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  &[data-focused] {
    border-color: var(--color-points);
    box-shadow: 0 0 0 2px color-mix(in oklch, var(--color-points) 27%, transparent);
  }
`;

const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.5rem;
`;

const ItemName = styled.span`
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--ink);
  line-height: 1.3;
`;

const Cost = styled.span`
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: var(--text-lg);
  font-weight: 700;
  color: var(--color-points);
  white-space: nowrap;
  flex-shrink: 0;
`;

const CoinDot = styled.span`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #ffe066, var(--color-points));
  display: inline-block;
  flex-shrink: 0;
`;

const ItemDescription = styled.p`
  font-size: var(--text-body);
  color: var(--ink-quiet);
  margin: 0;
  line-height: 1.4;
  flex: 1;
`;

const CardFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.5rem;
  margin-top: auto;
`;

const OwnedBadge = styled.span`
  font-size: var(--text-body);
  color: light-dark(var(--color-primary-600), var(--color-primary-400));
  font-weight: 600;
`;

const FeedbackMsg = styled.p`
  font-size: var(--text-body);
  color: light-dark(var(--color-rose-700), var(--color-rose-300));
  margin: 0;
  text-align: right;
`;
