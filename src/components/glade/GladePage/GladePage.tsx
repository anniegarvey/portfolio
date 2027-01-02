"use client";

import { Coins } from "lucide-react";
import { keyframes, styled } from "next-yak";
import { type ReactNode, useId } from "react";
import { Button } from "@/components/Button";
import { CollectionPanel } from "@/components/glade/CollectionPanel";
import { DailyDigest } from "@/components/glade/DailyDigest";
import { GladeScene } from "@/components/glade/GladeScene";
import { KitchenPanel } from "@/components/glade/KitchenPanel";
import { PantryPanel } from "@/components/glade/PantryPanel";
import { ResetGlade } from "@/components/glade/ResetGlade";
import { RestartGlade } from "@/components/glade/RestartGlade";
import { SkillsPanel } from "@/components/glade/SkillsPanel";
import { TameCelebration } from "@/components/glade/TameCelebration";
import { TamedCard } from "@/components/glade/TamedCard";
import { VisitorCard } from "@/components/glade/VisitorCard";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { PageHeader, PageTitle } from "@/components/PageHeader";
import { PageTabList, Tab, TabPanel, Tabs } from "@/components/Tabs";
import { getTodayDateString } from "@/lib/date";
import { useGlade } from "@/lib/glade/context";
import { canInviteVisitor, inviteCost } from "@/lib/glade/extrasModule";
import { usePoints } from "@/lib/points/context";

export function GladePage() {
  const { state, celebration, tamedVisitor, tamedVisitorIndex } = useGlade();
  const visitorsHeadingId = useId();

  return (
    <MaxWidthWrapper as="main">
      <PageHeader>
        <PageTitle>Creature Glade</PageTitle>
      </PageHeader>

      <TameAnnouncement aria-atomic="true" aria-live="polite">
        {celebration ? `${celebration.creatureName} joined the glade!` : ""}
      </TameAnnouncement>

      <Layout>
        <TameCelebration />
        <GladeScene />
        <DailyDigest />

        <section aria-labelledby={visitorsHeadingId}>
          <SectionTitle id={visitorsHeadingId}>Wild visitors</SectionTitle>
          {state.visitors.length === 0 && !tamedVisitor ? (
            <EmptyVisitors>
              No wild creatures right now — someone new may wander in tomorrow.
            </EmptyVisitors>
          ) : (
            <VisitorGrid>
              {state.visitors.reduce<ReactNode[]>((acc, visitor, i) => {
                if (tamedVisitor !== null && tamedVisitorIndex === i) {
                  acc.push(
                    <TamedCard
                      key={`tamed-${tamedVisitor.id}`}
                      visitor={tamedVisitor}
                    />,
                  );
                }
                acc.push(<VisitorCard key={visitor.id} visitor={visitor} />);
                return acc;
              }, [])}
              {tamedVisitor &&
                (tamedVisitorIndex === null ||
                  tamedVisitorIndex >= state.visitors.length) && (
                  <TamedCard
                    key={`tamed-${tamedVisitor.id}`}
                    visitor={tamedVisitor}
                  />
                )}
            </VisitorGrid>
          )}
          <InviteButton />
        </section>

        <Tabs defaultValue="skills">
          <PageTabList aria-label="Glade sections">
            <Tab value="skills">Skills</Tab>
            <Tab value="kitchen">Kitchen</Tab>
            <Tab value="pantry">Pantry</Tab>
            <Tab value="collection">Collection</Tab>
          </PageTabList>

          <FadingPanel value="skills">
            <SkillsPanel />
          </FadingPanel>
          <FadingPanel value="kitchen">
            <KitchenPanel />
          </FadingPanel>
          <FadingPanel value="pantry">
            <PantryPanel />
          </FadingPanel>
          <FadingPanel value="collection">
            <CollectionPanel />
          </FadingPanel>
        </Tabs>

        <RestartGlade />
        <ResetGlade />
      </Layout>
    </MaxWidthWrapper>
  );
}

/** One more wild visitor for today, bought with points. */
function InviteButton() {
  const { state, inviteVisitor } = useGlade();
  const { points } = usePoints();
  const today = getTodayDateString();
  const cost = inviteCost(state, today);
  if (cost === null || !canInviteVisitor(state, today)) return null;
  return (
    <InviteRow>
      <Button
        aria-label={`Invite another visitor today for ${cost} points`}
        disabled={points < cost}
        onClick={inviteVisitor}
        size="sm"
        variant="outline"
      >
        Invite another visitor <Coins aria-hidden size={13} /> {cost}
      </Button>
    </InviteRow>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const TameAnnouncement = styled.span`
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

const SectionTitle = styled.h2`
  margin: 0 0 0.75rem;
  font-size: var(--text-xl);
`;

const EmptyVisitors = styled.p`
  margin: 0;
  font-style: italic;
  color: var(--ink-quiet);
`;

const VisitorGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
`;

const panelIn = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
`;

/* Radix mounts only the active panel, so this plays on every switch: enough
   to tie the new content to the tab you pressed, short enough not to be
   something you wait through. */
const FadingPanel = styled(TabPanel)`
  animation: ${panelIn} 180ms var(--ease-out) both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const InviteRow = styled.div`
  margin-top: 1rem;
`;
