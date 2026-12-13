"use client";

import { RefreshCw } from "lucide-react";
import { styled } from "next-yak";
import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { isToday } from "@/lib/date";
import {
  formatReadingTime,
  isRecheckDue,
  recheckDueAt,
} from "@/lib/energy-planner/capacityReadings";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import { POINTS_FOR } from "@/lib/points/awards";
import { usePoints } from "@/lib/points/context";

interface CapacityRecheckProps {
  onRecheck: () => void;
}

/**
 * Today's starting pace is provisional: this notes when it was set and, once
 * an activity is done or enough time has passed, offers a recheck.
 */
export function CapacityRecheck({ onRecheck }: CapacityRecheckProps) {
  const {
    capacityReadings,
    dailyCapacity,
    recordCapacityReading,
    resolvedActivities,
    currentDate,
  } = useEnergyPlanner();
  const { awardPoints } = usePoints();
  const [now, setNow] = useState(() => new Date());

  const start =
    isToday(currentDate) && capacityReadings.length === 1
      ? capacityReadings[0]
      : null;
  const completedCount = resolvedActivities.filter(
    (r) => r.instance.completed,
  ).length;
  const isDue = isRecheckDue(capacityReadings, completedCount, now);

  // Re-render when the delay runs out, so the offer appears on its own
  useEffect(() => {
    if (!start || isDue) return;
    const wait = recheckDueAt(start, completedCount).getTime() - Date.now();
    const timer = setTimeout(() => setNow(new Date()), Math.max(0, wait));
    return () => clearTimeout(timer);
  }, [start, isDue, completedCount]);

  if (!start) return null;

  if (!isDue) {
    return (
      <Note>
        Starting pace from {formatReadingTime(start.at)}, provisional. A recheck
        comes{" "}
        {completedCount === 0 ? "after your first finished activity or " : ""}
        at{" "}
        {formatReadingTime(recheckDueAt(start, completedCount).toISOString())}.
      </Note>
    );
  }

  return (
    <Card aria-label="Energy recheck" role="note">
      <Title>
        <RefreshCw aria-hidden size={14} />
        Time for a recheck?
      </Title>
      <Message>
        You set a starting pace at {formatReadingTime(start.at)}. What have your
        body and brain shown you since? Update the plan, not your worth.
      </Message>
      <Actions>
        <Button onClick={onRecheck} size="sm">
          Recheck
        </Button>
        <Button
          intent="secondary"
          onClick={(e) => {
            recordCapacityReading(dailyCapacity);
            awardPoints(
              POINTS_FOR.checkingEnergy,
              e.currentTarget.getBoundingClientRect(),
              "for checking in on your energy",
            );
          }}
          size="sm"
          variant="outline"
        >
          Still the same
        </Button>
      </Actions>
    </Card>
  );
}

const Note = styled.p`
  margin: -8px 0 0;
  font-size: 0.8rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Card = styled.section`
  display: flex;
  flex-direction: column;
  gap: 8px;
  background-color: light-dark(var(--color-primary-50), oklch(18% 0.03 270));
  border: 1px solid light-dark(var(--color-primary-200), var(--color-primary-800));
  border-radius: 12px;
  padding: 16px 20px;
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
  gap: 8px;
  margin-top: 4px;
`;
