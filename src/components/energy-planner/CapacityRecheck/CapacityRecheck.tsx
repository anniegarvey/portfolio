"use client";

import { RefreshCw } from "lucide-react";
import { styled } from "next-yak";
import { Button } from "@/components/Button";
import { formatReadingTime } from "@/lib/energy-planner/capacityReadings";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import { POINTS_FOR } from "@/lib/points/awards";
import { usePoints } from "@/lib/points/context";
import { useStartingPace } from "./useStartingPace";

interface CapacityRecheckProps {
  onRecheck: () => void;
}

/**
 * Today's starting pace is provisional: once an activity is done or enough
 * time has passed, this offers a recheck. Until then, the usage key says when
 * it comes.
 */
export function CapacityRecheck({ onRecheck }: CapacityRecheckProps) {
  const { dailyCapacity, recordCapacityReading } = useEnergyPlanner();
  const { awardPoints } = usePoints();
  const { start, isDue } = useStartingPace();

  if (!(start && isDue)) return null;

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
