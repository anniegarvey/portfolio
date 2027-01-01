"use client";

import { Lightbulb, X } from "lucide-react";
import Link from "next/link";
import { styled } from "next-yak";
import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { colourThemeCss, useTheme } from "@/components/ThemeProvider";
import { useLocalPreference } from "@/hooks/useLocalPreference";
import { getTodayDateString } from "@/lib/date";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import { currentDevice } from "@/lib/energy-planner/device";
import { loadDriveState } from "@/lib/energy-planner/driveBackup";
import {
  isInstallTipDismissed,
  recordVisit,
  shouldShowInstallTip,
} from "@/lib/energy-planner/installTip";
import { FINISHED_LOOK_KEY } from "@/lib/energy-planner/preferences";
import {
  hideTip,
  hideTipToday,
  isTipHiddenToday,
  loadHiddenTips,
  loadTipLog,
  recordTipShown,
  TIPS_KEY,
  tipsDue,
  unhideTip,
} from "@/lib/energy-planner/tips";
import { isInstalledApp } from "@/lib/energy-planner/utils";
import { useWellnessCheck } from "@/lib/wellness/context";

interface Visit {
  today: string;
  visitCount: number;
  log: ReturnType<typeof loadTipLog>;
  hiddenTips: string[];
  driveConnected: boolean;
}

/** A tip on the visits when one is due, with a link to what it's about. */
export function TipCard() {
  const [enabled] = useLocalPreference(TIPS_KEY, "on");
  // As it was when the check-in opened, so the tip doesn't change under you
  const [visit, setVisit] = useState<Visit | null>(null);
  const [closed, setClosed] = useState(true);
  const [offset, setOffset] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const { oneOffActivities, repeatingActivities, energyTypes, zones } =
    useEnergyPlanner();
  const { config, isLoading } = useWellnessCheck();
  const [finishedLook] = useLocalPreference(FINISHED_LOOK_KEY, "");
  const { colourTheme } = useTheme();

  useEffect(() => {
    const today = getTodayDateString();
    const visitCount = recordVisit(today);
    setVisit({
      today,
      visitCount,
      log: loadTipLog(),
      hiddenTips: loadHiddenTips(),
      driveConnected: loadDriveState().connected,
    });
    // The install tip is this visit's tip when it shows
    const installTipShowing = shouldShowInstallTip({
      visitCount,
      installed: isInstalledApp(),
      dismissed: isInstallTipDismissed(),
      device: currentDevice(),
      canPrompt: false,
    });
    setClosed(installTipShowing || isTipHiddenToday(today));
  }, []);

  const due =
    visit && !isLoading
      ? tipsDue({
          today: visit.today,
          visitCount: visit.visitCount,
          log: visit.log,
          hidden: visit.hiddenTips,
          setup: {
            oneOffActivities,
            repeatingActivities,
            energyTypes,
            zones,
            burnoutOn: config.burnout?.enabled ?? false,
            driveConnected: visit.driveConnected,
            finishedLookChosen: finishedLook !== "",
            coloursChosen: colourThemeCss(colourTheme) !== "",
          },
        })
      : [];
  const tip =
    enabled === "off" || closed || due.length === 0
      ? null
      : due[offset % due.length];

  const tipId = tip?.id;
  useEffect(() => {
    if (tipId) recordTipShown(tipId, getTodayDateString());
  }, [tipId]);

  if (!tip) return null;

  const toggleDismissed = () => {
    if (dismissed) unhideTip(tip.id);
    else hideTip(tip.id);
    setDismissed(!dismissed);
  };

  return (
    <Card aria-label="Tip" role="note">
      <Top>
        <Title>
          <Lightbulb aria-hidden size={14} />
          Tip
        </Title>
        <Button
          aria-label="Hide tips for today"
          intent="secondary"
          onClick={() => {
            hideTipToday(getTodayDateString());
            setClosed(true);
          }}
          size="icon"
          variant="ghost"
        >
          <X size={14} />
        </Button>
      </Top>
      <Message aria-live="polite">
        {dismissed
          ? "That tip won't show again. You can bring it back in settings."
          : tip.text}
      </Message>
      <Actions>
        {!dismissed && tip.cta && (
          <CtaLink href={tip.cta.href}>{tip.cta.label}</CtaLink>
        )}
        {!dismissed && due.length > 1 && (
          <Button
            intent="secondary"
            onClick={() => setOffset(offset + 1)}
            size="sm"
            variant="ghost"
          >
            Next tip
          </Button>
        )}
        {/* One button for both, so it keeps the focus when it changes */}
        <Button
          intent="secondary"
          onClick={toggleDismissed}
          size="sm"
          variant="ghost"
        >
          {dismissed ? "Undo" : "Don't show again"}
        </Button>
      </Actions>
    </Card>
  );
}

const Card = styled.section`
  display: flex;
  flex-direction: column;
  gap: 6px;
  background-color: light-dark(var(--color-primary-50), var(--tint-card));
  border: 1px solid light-dark(var(--color-primary-200), var(--color-primary-800));
  border-radius: var(--radius-lg);
  padding: 10px 12px 12px 20px;
`;

const Top = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Title = styled.h3`
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: var(--text-md);
  font-weight: 650;
  color: light-dark(var(--color-primary-800), var(--color-primary-100));
`;

const Message = styled.p`
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.45;
  color: var(--ink-muted);
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

const CtaLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 0 12px;
  border-radius: var(--radius-md);
  background: var(--color-primary-600);
  color: white;
  font-size: var(--text-sm);
  font-weight: 600;
  text-decoration: none;

  &:hover {
    background: var(--color-primary-700);
  }
`;
