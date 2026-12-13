"use client";

import { Coins } from "lucide-react";
import { styled } from "next-yak";
import { useEffect, useId, useRef } from "react";
import { Toggletip } from "@/components/Toggletip";
import { EARNING_RULES } from "@/lib/points/awards";
import { usePoints } from "@/lib/points/context";
import { formatMultiplier, usePointsMultiplier } from "@/lib/points/prestige";
import { usePointsToast } from "@/lib/points/toastPreference";

export function PointsDisplay() {
  const { points } = usePoints();
  const multiplier = usePointsMultiplier();
  const prevRef = useRef(points);
  const wrapperRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (points !== prevRef.current && wrapperRef.current) {
      wrapperRef.current.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.45)" },
          { transform: "scale(0.92)" },
          { transform: "scale(1)" },
        ],
        { duration: 380, easing: "ease-out" },
      );
    }
    prevRef.current = points;
  }, [points]);

  return (
    <Toggletip
      content={<PointsExplainer multiplier={multiplier} />}
      trigger={(props) => (
        <Wrapper
          // The coin icon alone doesn't say "points" to a screen reader
          aria-label={
            multiplier > 1
              ? `${points} points, restart bonus ${formatMultiplier(multiplier)}`
              : `${points} points`
          }
          data-points-display
          ref={wrapperRef}
          type="button"
          {...props}
        >
          <Coins aria-hidden="true" size={15} />
          <Count>{points}</Count>
          {multiplier > 1 && (
            <Multiplier>{formatMultiplier(multiplier)}</Multiplier>
          )}
        </Wrapper>
      )}
    />
  );
}

function PointsExplainer({ multiplier }: { multiplier: number }) {
  const [toastOn, setToastOn] = usePointsToast();
  const switchId = useId();

  return (
    <Explainer>
      <Heading>Points</Heading>
      <p>
        Earn points by planning in the Energy Planner, then spend them in
        Bonsai, Glade and Meadowmere.
      </p>
      <Rules>
        {EARNING_RULES.map((rule) => (
          <li key={rule.action}>
            <span>{rule.action}</span>
            <RulePoints>{rule.points}</RulePoints>
          </li>
        ))}
      </Rules>
      {multiplier > 1 && (
        <p>
          Restarting a game adds a bonus: every point you earn is multiplied by{" "}
          {formatMultiplier(multiplier)}.
        </p>
      )}
      <SwitchRow htmlFor={switchId}>
        <input
          checked={toastOn}
          id={switchId}
          onChange={(e) => setToastOn(e.target.checked)}
          type="checkbox"
        />
        Show a note each time you earn points
      </SwitchRow>
    </Explainer>
  );
}

const Wrapper = styled.button`
  display: flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--color-points);
  font: inherit;
  font-weight: 700;
  font-size: 0.9rem;
  padding: 0.3rem 0.6rem;
  border-radius: 6px;
  border: 1px solid color-mix(in oklch, var(--color-points) 40%, transparent);
  background: color-mix(in oklch, var(--color-points) 6%, transparent);
  user-select: none;
  line-height: 1;
  text-align: start;
  cursor: pointer;

  &:hover {
    background: color-mix(in oklch, var(--color-points) 14%, transparent);
  }

  &:focus-visible {
    outline: 2px solid var(--color-points);
    outline-offset: 2px;
  }
`;

const Count = styled.span`
  font-variant-numeric: tabular-nums;
  min-width: 2ch;
`;

const Multiplier = styled.span`
  font-size: 0.75rem;
  font-weight: 600;
  opacity: 0.85;
`;

const Explainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  /* The popover's 280px, less its padding */
  width: min(252px, calc(90vw - 28px));

  p {
    margin: 0;
  }
`;

const Heading = styled.p`
  font-weight: 700;
  color: var(--color-points);
`;

const Rules = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;

  li {
    display: flex;
    justify-content: space-between;
    gap: 0.75rem;
  }
`;

const RulePoints = styled.span`
  font-weight: 700;
  color: var(--color-points);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
`;

const SwitchRow = styled.label`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  cursor: pointer;

  input {
    width: 1.1rem;
    height: 1.1rem;
    accent-color: var(--color-points);
  }
`;
