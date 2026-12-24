"use client";

import { styled } from "next-yak";
import { Button } from "@/components/Button";
import { useShowDrafts } from "./useShowDrafts";

/** Says how many drafts are hidden or shown here, and switches between them. */
export function DraftsToggle({ count }: { count: number }) {
  const [showDrafts, setShowDrafts] = useShowDrafts();
  if (count === 0) return null;

  const drafts = count === 1 ? "1 draft" : `${count} drafts`;
  return (
    <Row>
      <Message role="status">
        {showDrafts ? `Includes ${drafts}` : `${drafts} hidden`}. Drafts haven’t
        been checked against sources yet.
      </Message>
      <Button
        intent="secondary"
        onClick={() => setShowDrafts(!showDrafts)}
        size="sm"
      >
        {showDrafts ? "Hide drafts" : "Show drafts"}
      </Button>
    </Row>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  padding: 14px 18px;
  border-radius: 10px;
  font-size: 0.95rem;
  background: light-dark(var(--color-orange-100), var(--color-orange-950));
  color: light-dark(var(--color-grey-800), var(--color-grey-100));
`;

const Message = styled.p`
  /* Doubled to win over the paragraph spacing of a trait's page */
  && {
    flex: 1 1 16rem;
    margin: 0;
  }
`;
