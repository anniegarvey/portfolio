"use client";

import * as RadixTabs from "@radix-ui/react-tabs";
import { css, styled } from "next-yak";
import { QUERIES } from "@/lib/constants";

export const TabPanel = RadixTabs.Content;

export const Tabs = styled(RadixTabs.Root)`
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
`;

/** `sm` is for tabs inside another tab's panel. */
export const TabList = styled(RadixTabs.List)<{ $size?: "sm" | "lg" }>`
  display: flex;
  /* Drawn inside, so scrolling doesn't clip the active tab's line over it */
  box-shadow: inset 0 -2px var(--divider);
  font-size: var(--text-lg);

  ${({ $size = "lg" }) =>
    $size === "sm"
      ? css`
          flex-wrap: wrap;
        `
      : css`
          overflow-x: auto;
          overflow-y: hidden;

          @media ${QUERIES.PHABLET_UP} {
            --tab-padding: var(--space-4);
            font-size: var(--text-xl);
          }
        `}
`;

export const Tab = styled(RadixTabs.Trigger)`
  background: none;
  border: none;
  border-bottom: 3px solid transparent;
  padding: var(--space-2) var(--tab-padding, var(--space-3));
  font-size: inherit;
  font-weight: 700;
  white-space: nowrap;
  flex-shrink: 0;
  color: var(--ink-quiet);
  cursor: pointer;
  transition: color 150ms var(--ease-out), border-color 150ms var(--ease-out);

  &[data-state="active"] {
    color: light-dark(var(--color-primary-600), var(--color-primary-400));
    border-bottom-color: light-dark(var(--color-primary-600), var(--color-primary-400));
  }

  &:hover:not([data-state="active"]) {
    color: var(--ink-muted);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: -2px;
    border-radius: var(--radius-sm);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
