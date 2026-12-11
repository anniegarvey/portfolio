"use client";

import { styled } from "next-yak";
import { useEffect, useId, useState } from "react";
import {
  MAX_PUT_OFF_WINDOW_DAYS,
  type HardToStartSettings as Settings,
} from "@/lib/energy-planner/utils";

interface HardToStartSettingsProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
}

// Numbers are saved on blur, so typing "14" doesn't pass through "1"
export function HardToStartSettings({
  settings,
  onChange,
}: HardToStartSettingsProps) {
  const thresholdId = useId();
  const windowId = useId();
  const [threshold, setThreshold] = useState(String(settings.threshold));
  const [windowDays, setWindowDays] = useState(String(settings.windowDays));

  useEffect(() => {
    setThreshold(String(settings.threshold));
    setWindowDays(String(settings.windowDays));
  }, [settings]);

  const save = () =>
    onChange({ threshold: Number(threshold), windowDays: Number(windowDays) });

  return (
    <Details>
      <summary>Hard-to-start nudges</summary>
      <Explainer>
        An activity counts as hard to start once you&apos;ve put it off on
        enough days: skipped it, moved it to a later day, or left it undone. Its
        card then suggests a tiny first step and a time to begin. Activities
        rated 6 or more for &quot;How hard to start?&quot; count too.
      </Explainer>
      <Fields>
        <label htmlFor={thresholdId}>Put off on</label>
        <NumberInput
          id={thresholdId}
          inputMode="numeric"
          max={MAX_PUT_OFF_WINDOW_DAYS}
          min={1}
          onBlur={save}
          onChange={(e) => setThreshold(e.target.value)}
          type="number"
          value={threshold}
        />
        <label htmlFor={windowId}>days in the last</label>
        <NumberInput
          id={windowId}
          inputMode="numeric"
          max={MAX_PUT_OFF_WINDOW_DAYS}
          min={1}
          onBlur={save}
          onChange={(e) => setWindowDays(e.target.value)}
          type="number"
          value={windowDays}
        />
        <span>days</span>
      </Fields>
    </Details>
  );
}

const Details = styled.details`
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));

  & > summary {
    cursor: pointer;
    font-weight: 600;
  }
`;

const Explainer = styled.p`
  margin: 8px 0 12px;
  font-size: 0.875rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const Fields = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

const NumberInput = styled.input`
  width: 4.5rem;
  padding: 0.375rem 0.5rem;
  border: 1px solid var(--color-grey-500);
  border-radius: 0.25rem;
  background: transparent;
  color: inherit;

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;
