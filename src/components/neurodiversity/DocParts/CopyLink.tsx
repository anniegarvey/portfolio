"use client";

import { Check, Link2 } from "lucide-react";
import { styled } from "next-yak";
import { useEffect, useState } from "react";

const CONFIRM_MS = 2600;

/** Copies a link to one part of the page. */
export function CopyLink({ id, name }: { id: string; name?: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    const url = new URL(`#${id}`, window.location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // No clipboard access: put the link in the address bar to copy by hand.
      window.location.hash = id;
    }
  };

  return (
    <Wrapper data-copy-link>
      <CopyButton
        aria-label={name ? `Copy link to ${name}` : "Copy link to this section"}
        onClick={copy}
        type="button"
      >
        {copied ? (
          <Check aria-hidden="true" size={16} />
        ) : (
          <Link2 aria-hidden="true" size={16} />
        )}
      </CopyButton>
      <Status role="status">{copied && "Link copied"}</Status>
    </Wrapper>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Wrapper = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
`;

const CopyButton = styled.button`
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: light-dark(var(--color-grey-500), var(--color-grey-400));
  cursor: pointer;
  touch-action: manipulation;

  &:hover {
    background: light-dark(var(--color-grey-200), var(--color-grey-800));
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
  }

  @media (pointer: coarse) {
    width: 44px;
    height: 44px;
  }
`;

const Status = styled.span`
  font-size: 0.8rem;
  font-weight: 400;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;
