"use client";

import { Lightbulb, X } from "lucide-react";
import Link from "next/link";
import { styled } from "next-yak";
import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { useLocalPreference } from "@/hooks/useLocalPreference";
import { getTodayDateString } from "@/lib/date";
import { currentDevice } from "@/lib/energy-planner/device";
import {
  isInstallTipDismissed,
  recordVisit,
  shouldShowInstallTip,
} from "@/lib/energy-planner/installTip";
import {
  hideTipToday,
  isTipHiddenToday,
  TIPS_KEY,
  tipForVisit,
} from "@/lib/energy-planner/tips";
import { isInstalledApp } from "@/lib/energy-planner/utils";

/** One tip a visit, with a link to the part of the app it's about. */
export function TipCard() {
  const [enabled] = useLocalPreference(TIPS_KEY, "on");
  const [visitCount, setVisitCount] = useState(0);
  const [hidden, setHidden] = useState(true);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const today = getTodayDateString();
    const count = recordVisit(today);
    setVisitCount(count);
    // The install tip is this visit's tip when it shows
    const installTipShowing = shouldShowInstallTip({
      visitCount: count,
      installed: isInstalledApp(),
      dismissed: isInstallTipDismissed(),
      device: currentDevice(),
      canPrompt: false,
    });
    setHidden(installTipShowing || isTipHiddenToday(today));
  }, []);

  const tip = tipForVisit(visitCount, offset);
  if (enabled === "off" || hidden || !tip) return null;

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
            setHidden(true);
          }}
          size="icon"
          variant="ghost"
        >
          <X size={14} />
        </Button>
      </Top>
      <Message>{tip.text}</Message>
      <Actions>
        {tip.cta && <CtaLink href={tip.cta.href}>{tip.cta.label}</CtaLink>}
        <Button
          intent="secondary"
          onClick={() => setOffset(offset + 1)}
          size="sm"
          variant="ghost"
        >
          Next tip
        </Button>
      </Actions>
    </Card>
  );
}

const Card = styled.section`
  display: flex;
  flex-direction: column;
  gap: 6px;
  background-color: light-dark(var(--color-primary-50), oklch(18% 0.03 270));
  border: 1px solid light-dark(var(--color-primary-200), var(--color-primary-800));
  border-radius: 12px;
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
  font-size: 0.95rem;
  font-weight: 650;
  color: light-dark(var(--color-primary-800), var(--color-primary-100));
`;

const Message = styled.p`
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.45;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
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
  border-radius: 8px;
  background: var(--color-primary-600);
  color: white;
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;

  &:hover {
    background: var(--color-primary-700);
  }
`;
