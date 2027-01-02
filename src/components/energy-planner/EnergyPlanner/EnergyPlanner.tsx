"use client";

import { Heart, Info, Settings } from "lucide-react";
import Link from "next/link";
import { styled } from "next-yak";
import { useEffect, useRef, useState } from "react";
import { CreateActivity } from "@/components/energy-planner/CreateActivity";
import { DayPlanner } from "@/components/energy-planner/DayPlanner";
import { EnergyCapacityModal } from "@/components/energy-planner/EnergyCapacityModal";
import { PlannerIntro } from "@/components/energy-planner/PlannerIntro";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { PageHeader, PageTitle } from "@/components/PageHeader";
import { useActivityReminders } from "@/hooks/useActivityReminders";
import { useDriveSyncPaused } from "@/hooks/useDriveSyncPaused";
import { useLocalPreference } from "@/hooks/useLocalPreference";
import { useNewDay } from "@/hooks/useNewDay";
import { usePushReminderSync } from "@/hooks/usePushReminderSync";
import { isToday } from "@/lib/date";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import {
  INTRO_REPLAY_PARAM,
  INTRO_SEEN_KEY,
  shouldShowIntro,
} from "@/lib/energy-planner/intro";
import { JOT_AUTOFOCUS_KEY } from "@/lib/energy-planner/preferences";
import type { Activity } from "@/lib/energy-planner/schema";
import { isInstalledApp } from "@/lib/energy-planner/utils";

export function EnergyPlanner() {
  const {
    currentDate,
    dailyCapacity,
    capacityReadings,
    dayPlan,
    goToToday,
    isLoading,
    oneOffActivities,
    repeatingActivities,
  } = useEnergyPlanner();
  useActivityReminders(oneOffActivities, repeatingActivities);
  usePushReminderSync(oneOffActivities, repeatingActivities, dayPlan);

  const syncPaused = useDriveSyncPaused();

  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | undefined>(
    undefined,
  );

  const [creationContext, setCreationContext] = useState<
    { date: string; zoneId?: string } | undefined
  >(undefined);
  const [onActivityCreated, setOnActivityCreated] = useState<
    (() => void) | undefined
  >(undefined);
  const [onActivityCreatedWithType, setOnActivityCreatedWithType] = useState<
    ((type: "one-off" | "repeating") => void) | undefined
  >(undefined);

  const [isCapacityModalOpen, setIsCapacityModalOpen] = useState(false);
  const jotBoxRef = useRef<HTMLInputElement>(null);
  const capacityAutoOpened = useRef(false);
  const [jotAutofocus] = useLocalPreference(JOT_AUTOFOCUS_KEY, "on");
  const [introSeen, setIntroSeen] = useLocalPreference(INTRO_SEEN_KEY, "");
  const [replayIntro, setReplayIntro] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has(INTRO_REPLAY_PARAM)) {
      setReplayIntro(true);
    }
  }, []);
  const showIntro =
    !isLoading &&
    shouldShowIntro({
      seen: introSeen === "true",
      replay: replayIntro,
      activityCount: oneOffActivities.length + repeatingActivities.length,
      readingCount: capacityReadings.length,
    });
  const finishIntro = () => {
    setIntroSeen("true");
    setReplayIntro(false);
    if (window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  };

  // In the installed app the day's first energy prompt often comes before the
  // idea that prompted opening the app is jotted down
  const handleCapacityModalCloseFocus = (event: Event) => {
    const fromDailyPrompt = capacityAutoOpened.current;
    capacityAutoOpened.current = false;
    if (jotAutofocus === "off") return;
    if (!(fromDailyPrompt && isInstalledApp() && jotBoxRef.current)) return;
    event.preventDefault();
    jotBoxRef.current.focus();
  };

  useNewDay({
    currentDate,
    // The new day's energy check would open on top of a half-filled activity
    busy: isActivityModalOpen,
    onNewDay: () => {
      // An energy check still open is the old day's; the new day opens its own
      setIsCapacityModalOpen(false);
      goToToday();
    },
  });

  const viewingToday = isToday(currentDate);

  // Auto-open capacity modal if no capacities have been set yet for today
  useEffect(() => {
    // The welcome screens come first, then the day's first energy check
    if (isLoading || !viewingToday || showIntro) return;

    const hasCapacities = Object.values(dailyCapacity).some((val) => val > 0);
    if (!hasCapacities) {
      capacityAutoOpened.current = true;
      setIsCapacityModalOpen(true);
    }
  }, [viewingToday, dailyCapacity, isLoading, showIntro]);

  const handleOpenCreate = (
    context?: { date: string; zoneId?: string },
    onCreated?: () => void,
    onCreatedWithType?: (type: "one-off" | "repeating") => void,
  ) => {
    setEditingActivity(undefined);
    setCreationContext(context);
    // Use a function wrapper to avoid useState treating it as an updater fn
    setOnActivityCreated(onCreated ? () => onCreated : undefined);
    setOnActivityCreatedWithType(
      onCreatedWithType ? () => onCreatedWithType : undefined,
    );
    setIsActivityModalOpen(true);
  };

  const handleEditActivity = (activity: Activity) => {
    setEditingActivity(activity);
    setCreationContext({ date: currentDate }); // Provide date context even for editing
    setIsActivityModalOpen(true);
  };

  const handleCloseActivityModal = () => {
    setIsActivityModalOpen(false);
    setEditingActivity(undefined);
    setCreationContext(undefined);
    setOnActivityCreated(undefined);
    setOnActivityCreatedWithType(undefined);
  };

  return (
    <MaxWidthWrapper as="main">
      <PageHeader>
        <PageTitle>Energy Planner</PageTitle>
        <ActionRow>
          <WellnessLink href="/energy-planner/about">
            <Info size={14} />
            About
          </WellnessLink>
          <WellnessLink href="/energy-planner/wellness">
            <Heart size={14} />
            Wellness
          </WellnessLink>
          <WellnessLink href="/energy-planner/settings">
            <Settings size={14} />
            Settings{" "}
            {syncPaused && (
              <PausedDot aria-label="Drive sync is paused" role="img" />
            )}
          </WellnessLink>
        </ActionRow>
      </PageHeader>

      <Layout>
        {/* DateSelector is now a property passed down or rendered inside DayPlanner per design */}
        <DayPlanner
          jotBoxRef={jotBoxRef}
          onEditActivity={handleEditActivity}
          onOpenCapacityModal={() => setIsCapacityModalOpen(true)}
          onOpenCreateActivity={handleOpenCreate}
        />

        <CreateActivity
          creationContext={creationContext}
          editingActivity={editingActivity}
          isOpen={isActivityModalOpen}
          onClose={handleCloseActivityModal}
          onCreated={onActivityCreated}
          onCreatedWithType={onActivityCreatedWithType}
        />

        <EnergyCapacityModal
          isOpen={isCapacityModalOpen}
          onClose={() => {
            setIsCapacityModalOpen(false);
          }}
          onCloseAutoFocus={handleCapacityModalCloseFocus}
        />
        <PlannerIntro isOpen={showIntro} onFinish={finishIntro} />
      </Layout>
    </MaxWidthWrapper>
  );
}

const ActionRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.5rem;
`;

const WellnessLink = styled(Link)`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  /* Matches the small Button beside it */
  min-height: 44px;
  padding: 6px 12px;
  font-size: var(--text-sm);
  font-weight: 500;
  border-radius: var(--radius-md);
  border: 1px solid var(--edge);
  color: var(--ink-muted);
  white-space: nowrap;
  transition:
    background-color 0.2s,
    color 0.2s,
    border-color 0.2s;

  &:hover {
    background-color: light-dark(var(--color-grey-100), var(--color-grey-800));
    color: var(--ink);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
`;

const PausedDot = styled.span`
  position: absolute;
  top: -5px;
  right: -5px;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: #d97706;
  /* Lifts the dot off the button's border */
  border: 2px solid light-dark(var(--surface), var(--color-grey-900));
`;

const Layout = styled.div`
  display: flex;
  gap: 32px;
  flex-direction: column;
  padding-block: 16px;
`;
