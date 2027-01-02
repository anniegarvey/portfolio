"use client";

import { HelpCircle, X } from "lucide-react";
import { styled } from "next-yak";
import { useEffect, useRef } from "react";
import { Button } from "@/components/Button";
import { useLocalPreference } from "@/hooks/useLocalPreference";

/** How the constellation works. Shrinks to a button, and remembers that. */
export function MapHelp({ hasAnswers }: { hasAnswers: boolean }) {
  const [choice, setChoice] = useLocalPreference("trait-map-help", "");
  const isOpen = choice ? choice === "open" : !hasAnswers;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wasPressed = useRef(false);

  // The button that was pressed has gone, so the other one gets its focus
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when it opens or closes
  useEffect(() => {
    if (wasPressed.current) buttonRef.current?.focus({ preventScroll: true });
    wasPressed.current = false;
  }, [isOpen]);

  const toggle = () => {
    wasPressed.current = true;
    setChoice(isOpen ? "closed" : "open");
  };

  if (!isOpen) {
    return (
      <Small data-help>
        <Button
          aria-label="How this map works"
          intent="secondary"
          onClick={toggle}
          ref={buttonRef}
          size="icon"
        >
          <HelpCircle aria-hidden="true" size={20} />
        </Button>
      </Small>
    );
  }
  return (
    <Card data-help>
      <Top>
        <h2>How this map works</h2>
        <Button
          aria-label="Shrink to a button"
          onClick={toggle}
          ref={buttonRef}
          size="icon"
          variant="ghost"
        >
          <X aria-hidden="true" size={20} />
        </Button>
      </Top>
      <p>
        Choose a group’s name to zoom in. Each dotted circle is a trait. Choose
        one to read about it, or score how much it applies to you and it’ll
        light up.
      </p>
      <p>
        It’s for reflection, and can’t diagnose anything. Your scores are saved
        only in this browser.
      </p>
    </Card>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Small = styled.div`
  margin-left: auto;
  pointer-events: auto;
`;

const Card = styled.div`
  flex: 1;
  min-width: 0;
  padding: var(--space-2) var(--space-4) var(--space-4);
  border: 1px solid var(--edge);
  border-radius: var(--radius-lg);
  font-size: 0.95rem;
  background: light-dark(var(--surface), var(--color-grey-800));
  pointer-events: auto;
  overflow-y: auto;

  p + p {
    margin-top: var(--space-2);
  }
`;

const Top = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);

  h2 {
    font-size: var(--text-md);
  }
`;
