"use client";

import * as Tabs from "@radix-ui/react-tabs";
import dynamic from "next/dynamic";
import { styled } from "next-yak";
import { useEffect, useRef, useState } from "react";
import { GardenView } from "@/components/bonsai/GardenView";
import { TreeCollection } from "@/components/bonsai/TreeCollection";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { PageHeader, PageTitle } from "@/components/PageHeader";
import { measureTreeFrame, type TreeFrame } from "@/lib/bonsai/backdrop";
import { useBonsai } from "@/lib/bonsai/context";
import { describeGrowth } from "@/lib/bonsai/growthEvents";
import type { BonsaiTree } from "@/lib/bonsai/schema";
import { SPECIES_CONFIG } from "@/lib/bonsai/speciesConfig";
import { QUERIES } from "@/lib/constants";

// Split out of the route's first load: the shop and inventory only render when
// their tab is picked, and the tending modal only when a tree is opened.
const BonsaiShop = dynamic(() =>
  import("@/components/bonsai/BonsaiShop").then((m) => m.BonsaiShop),
);
const InventoryPanel = dynamic(() =>
  import("@/components/bonsai/InventoryPanel").then((m) => m.InventoryPanel),
);
const TendingModal = dynamic(() =>
  import("@/components/bonsai/TendingModal").then((m) => m.TendingModal),
);

export function BonsaiPage() {
  const { state, isLoading, advanceDay, demoMode, growthEvents } = useBonsai();
  const [tendingTreeId, setTendingTreeId] = useState<string | null>(null);
  // Where the tree stands in the garden, so the tend view can show the same
  // patch of scene behind it. Measured on open, from either the garden or the
  // collection: the garden is on the page either way.
  const [tendingFrame, setTendingFrame] = useState<TreeFrame | null>(null);
  const gardenRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState("collection");
  // A new object each time, so asking for the same item again still goes to it.
  const [shopRequest, setShopRequest] = useState<{ itemId: string }>();

  const handleOpenTree = (tree: BonsaiTree) => {
    const garden = gardenRef.current;
    const art = garden?.querySelector<HTMLElement>(
      `[data-tree-art="${tree.id}"]`,
    );
    setTendingFrame(garden && art ? measureTreeFrame(garden, art) : null);
    setTendingTreeId(tree.id);
  };

  const handleNavigateToShop = (itemId: string) => {
    setTendingTreeId(null);
    setActiveTab("shop");
    setShopRequest({ itemId });
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setShopRequest(undefined);
  };

  useEffect(() => {
    // The D shortcut is a demo-only fast-forward, mirroring the Advance Day
    // button; only wire it up when demo mode is active. The garden loads in a
    // transition, so a press before it lands would be overwritten by it.
    if (!demoMode || isLoading) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        e.target instanceof HTMLElement &&
        (e.target.matches("input, textarea, select") ||
          e.target.isContentEditable)
      )
        return;
      if (e.key.toLowerCase() === "d") advanceDay();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [advanceDay, demoMode, isLoading]);

  const tendingTree =
    tendingTreeId !== null
      ? (state.trees.find((t) => t.id === tendingTreeId) ?? null)
      : null;

  return (
    <MaxWidthWrapper as="main">
      <PageHeader>
        <PageTitle>Bonsai Garden</PageTitle>
      </PageHeader>

      {/* Always mounted, and the only place growth is announced: the flourish
          on each tree is decorative, so a garden of five reads out once. */}
      <GrowthAnnouncement aria-atomic="true" aria-live="polite">
        {describeGrowth(growthEvents, (treeId) => {
          const tree = state.trees.find((t) => t.id === treeId);
          return tree
            ? (tree.name ?? SPECIES_CONFIG[tree.speciesId].label)
            : "A tree";
        })}
      </GrowthAnnouncement>

      <Layout>
        <GardenView
          gardenRef={gardenRef}
          onNavigateToShop={handleNavigateToShop}
          onOpenTree={handleOpenTree}
        />

        <PageTabs onValueChange={handleTabChange} value={activeTab}>
          <PageTabsList aria-label="Bonsai sections">
            <PageTab value="collection">Collection</PageTab>
            <PageTab value="shop">Shop</PageTab>
            <PageTab value="inventory">Inventory</PageTab>
          </PageTabsList>

          <Tabs.Content value="collection">
            <TreeCollection
              onNavigateToShop={handleNavigateToShop}
              onOpenTree={handleOpenTree}
            />
          </Tabs.Content>
          <Tabs.Content value="shop">
            <BonsaiShop focusRequest={shopRequest} />
          </Tabs.Content>
          <Tabs.Content value="inventory">
            <InventoryPanel />
          </Tabs.Content>
        </PageTabs>
      </Layout>

      <TendingModal
        gardenFrame={tendingFrame}
        onClose={() => setTendingTreeId(null)}
        onNavigateToShop={handleNavigateToShop}
        tree={tendingTree}
      />
    </MaxWidthWrapper>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const GrowthAnnouncement = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

const Layout = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2rem;
  padding-bottom: 3rem;
`;

const PageTabs = styled(Tabs.Root)`
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
`;

const PageTabsList = styled(Tabs.List)`
  display: flex;
  border-bottom: 2px solid var(--divider);
  overflow-x: auto;
  overflow-y: hidden;
`;

const PageTab = styled(Tabs.Trigger)`
  background: none;
  border: none;
  padding: 0.6rem 0.85rem;
  font-size: 1.2rem;
  font-weight: 700;
  white-space: nowrap;
  flex-shrink: 0;

  @media ${QUERIES.PHABLET_UP} {
    padding: 0.6rem 1.25rem;
    font-size: 1.5rem;
  }
  color: var(--ink-quiet);
  cursor: pointer;
  border-bottom: 3px solid transparent;
  margin-bottom: -2px;
  transition: color 150ms ease, border-color 150ms ease;

  &[data-state="active"] {
    color: light-dark(var(--color-primary-600), var(--color-primary-400));
    border-bottom-color: light-dark(var(--color-primary-600), var(--color-primary-400));
  }

  &:hover:not([data-state="active"]) {
    color: var(--ink-muted);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
    border-radius: 4px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
