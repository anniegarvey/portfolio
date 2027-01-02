import { Lightbulb } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { styled } from "next-yak";

const LABEL = "Suggest an improvement";

export function SuggestionButton() {
  const pathname = usePathname();
  // The form labels the suggestion with the app it was opened from.
  const href =
    pathname === "/"
      ? "/suggestions"
      : `/suggestions?${new URLSearchParams({ from: pathname })}`;

  return (
    <StyledLink aria-label={LABEL} href={href} title={LABEL}>
      <Lightbulb aria-hidden="true" size={20} />
    </StyledLink>
  );
}

const StyledLink = styled(Link)`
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
