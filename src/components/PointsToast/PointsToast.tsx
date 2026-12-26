"use client";

import { Coins, X } from "lucide-react";
import { keyframes, styled } from "next-yak";
import { useEffect, useState } from "react";
import { type PointsAward, usePoints } from "@/lib/points/context";
import { formatMultiplier } from "@/lib/points/prestige";
import {
  isPointsToastEnabled,
  takeIntroTurn,
} from "@/lib/points/toastPreference";

/** How long a note stays up. */
const TOAST_MS = 4000;

interface Shown {
  award: PointsAward;
  intro: boolean;
}

/** A short note each time points are earned, saying how many and why. */
export function PointsToast() {
  const { lastAward } = usePoints();
  const [shown, setShown] = useState<Shown | null>(null);

  // Only a new award shows a note: switching notes back on doesn't replay
  // the last one
  useEffect(() => {
    if (!(lastAward && isPointsToastEnabled())) return;
    setShown({ award: lastAward, intro: takeIntroTurn() });
    const timer = setTimeout(() => setShown(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [lastAward]);

  return (
    // Always in the page, so screen readers announce what's put in it
    <Region aria-live="polite" role="status">
      {shown && (
        <Toast key={shown.award.id}>
          <Coins aria-hidden="true" size={18} />
          <Text>
            <Line>
              <Amount>+{shown.award.amount} points</Amount>
              {shown.award.reason && ` ${shown.award.reason}`}
              {shown.award.multiplier > 1 &&
                ` (with your ${formatMultiplier(shown.award.multiplier)} restart bonus)`}
            </Line>
            {shown.intro && (
              <Hint>
                Spend them in Bonsai, Glade and Meadowmere. Select your points
                at the top of the page to see what earns them.
              </Hint>
            )}
          </Text>
          <Close
            aria-label="Dismiss"
            onClick={() => setShown(null)}
            type="button"
          >
            <X aria-hidden="true" size={16} />
          </Close>
        </Toast>
      )}
    </Region>
  );
}

const Region = styled.div`
  position: fixed;
  left: 50%;
  bottom: max(1rem, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 1000;
  width: max-content;
  max-width: calc(100vw - 2rem);
  pointer-events: none;
`;

// Slides only, no fade, so the text never shows at low contrast
const rise = keyframes`
  from {
    transform: translateY(150%);
  }
`;

const Toast = styled.div`
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.65rem 0.6rem 0.65rem 0.9rem;
  border-radius: 10px;
  color: light-dark(var(--color-grey-900), var(--color-grey-50));
  background: light-dark(var(--surface), var(--color-grey-800));
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  border-left: 4px solid var(--color-points);
  box-shadow: 0 6px 24px rgb(0 0 0 / 0.18);
  font-size: 0.9rem;
  line-height: 1.4;

  > svg {
    flex: none;
    margin-top: 0.1rem;
    color: var(--color-points);
  }

  @media (prefers-reduced-motion: no-preference) {
    animation: ${rise} 220ms ease-out;
  }
`;

const Text = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  max-width: 34ch;
`;

const Line = styled.p`
  margin: 0;
`;

const Amount = styled.strong`
  color: var(--color-points);
`;

const Hint = styled.p`
  margin: 0;
  font-size: 0.8rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-300));
`;

const Close = styled.button`
  flex: none;
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  cursor: pointer;

  &:hover {
    background: light-dark(var(--color-grey-100), var(--color-grey-700));
  }

  &:focus-visible {
    outline: 2px solid var(--color-points);
    outline-offset: 1px;
  }
`;
