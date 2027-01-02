"use client";

import dynamic from "next/dynamic";
import { styled } from "next-yak";
import { useEffect, useRef, useState } from "react";
import { GardenView } from "@/components/bonsai/GardenView";
import { TreeCollection } from "@/components/bonsai/TreeCollection";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { PageHeader, PageTitle } from "@/components/PageHeader";
import { PageTabList, Tab, TabPanel, Tabs } from "@/components/Tabs";
import { measureTreeFrame, type TreeFrame } from "@/lib/bonsai/backdrop";
import { useBonsai } from "@/lib/bonsai/context";
import { describeGrowth } from "@/lib/bonsai/growthEvents";
import type { BonsaiTree } from "@/lib/bonsai/schema";
import { SPECIES_CONFIG } from "@/lib/bonsai/speciesConfig";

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

        <Tabs onValueChange={handleTabChange} value={activeTab}>
          <PageTabList aria-label="Bonsai sections">
            <Tab value="collection">Collection</Tab>
            <Tab value="shop">Shop</Tab>
            <Tab value="inventory">Inventory</Tab>
          </PageTabList>

          <TabPanel value="collection">
            <TreeCollection
              onNavigateToShop={handleNavigateToShop}
              onOpenTree={handleOpenTree}
            />
          </TabPanel>
          <TabPanel value="shop">
            <BonsaiShop focusRequest={shopRequest} />
          </TabPanel>
          <TabPanel value="inventory">
            <InventoryPanel />
          </TabPanel>
        </Tabs>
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
