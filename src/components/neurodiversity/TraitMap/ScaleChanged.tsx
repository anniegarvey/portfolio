"use client";

import { styled } from "next-yak";
import type { RefObject } from "react";
import { Button } from "@/components/Button";

/** Asks whether an answer to an older version of a scale still fits. */
export function ScaleChanged({
  fieldsetRef,
  onKeep,
}: {
  fieldsetRef: RefObject<HTMLFieldSetElement | null>;
  onKeep: () => void;
}) {
  return (
    <Changed>
      <p>
        These descriptions have changed since you answered. Does your answer
        still fit?
      </p>
      <Button
        intent="secondary"
        onClick={() => {
          onKeep();
          // This button is about to go, so don't leave focus nowhere
          fieldsetRef.current
            ?.querySelector<HTMLInputElement>("input:checked")
            ?.focus();
        }}
        size="sm"
      >
        It still fits
      </Button>
    </Changed>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Changed = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin-bottom: 14px;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 0.95rem;
  background: light-dark(var(--color-orange-100), var(--color-orange-950));
`;
