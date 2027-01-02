import { styled } from "next-yak";

/** The bordered icon button the nav's theme and sound toggles share. */
export const NavIconButton = styled.button`
  background: none;
  border: 1px solid var(--edge);
  border-radius: var(--radius-md);
  color: var(--ink-muted);
  cursor: pointer;
  padding: 8px;
  min-width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: manipulation;
  transition: background-color 200ms ease, color 200ms ease,
    border-color 200ms ease;

  &:hover {
    background-color: var(--color-primary-700);
    border-color: var(--color-primary-500);
    color: var(--color-primary-100);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
