"use client";

import { Printer } from "lucide-react";
import { styled } from "next-yak";
import { Button } from "@/components/Button";

export function PrintButton() {
  return (
    <Button
      intent="secondary"
      leftIcon={<Printer aria-hidden="true" size={18} />}
      onClick={() => window.print()}
      variant="outline"
    >
      Print
    </Button>
  );
}

/** Just an icon, for where there's little room. */
export function PrintIconButton() {
  return (
    <Button
      aria-label="Print"
      intent="secondary"
      onClick={() => window.print()}
      size="icon"
    >
      <Printer aria-hidden="true" size={20} />
    </Button>
  );
}

/** The top of a printed map, as the page's own heading stays on the screen. */
export function PaperHeading({ children }: { children: string }) {
  return (
    <Heading>
      <h1>My trait map</h1>
      <p>
        {children} A higher score only means that a trait applies more. This is
        for reflection, and can’t diagnose anything.
      </p>
    </Heading>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Heading = styled.div`
  display: none;

  @media print {
    display: block;
  }

  h1 {
    margin-bottom: 4px;
    font-size: 1.5rem;
    line-height: 1.2;
  }

  p {
    font-size: 0.9rem;
    line-height: 1.4;
  }
`;
