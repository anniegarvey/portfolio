"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { styled } from "next-yak";
import { type ReactNode, useState } from "react";
import { PointsDisplay } from "@/components/PointsDisplay";
import { QUERIES } from "@/lib/constants";
import { InfinitySymbol } from "./InfinitySymbol";
import {
  CASE_STUDIES,
  LIVE_APPS,
  NEURODIVERSITY,
  NEURODIVERSITY_LABEL,
  PLAYGROUND_LABEL,
  type ProjectLink,
} from "./projects";
import { SoundToggle } from "./SoundToggle";
import { SuggestionButton } from "./SuggestionButton";
import { ThemeToggle } from "./ThemeToggle";

export function MobileDrawer() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [playgroundOpen, setPlaygroundOpen] = useState(false);
  const [neurodiversityOpen, setNeurodiversityOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);

  const isCurrent = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  // Each time the menu opens, expand only the group holding the current page.
  const handleOpenChange = (next: boolean) => {
    if (next) {
      setPlaygroundOpen(LIVE_APPS.some((app) => isCurrent(app.href)));
      setNeurodiversityOpen(NEURODIVERSITY.some((doc) => isCurrent(doc.href)));
      setProjectsOpen(CASE_STUDIES.some((cs) => isCurrent(cs.href)));
    }
    setOpen(next);
  };

  const handleLinkClick = () => setOpen(false);

  return (
    <MobileNav>
      <PointsDisplay />
      <SuggestionButton />
      <Dialog.Root onOpenChange={handleOpenChange} open={open}>
        <Dialog.Trigger asChild>
          <HamburgerButton aria-label="Toggle navigation menu">
            <Menu aria-hidden="true" size={32} />
          </HamburgerButton>
        </Dialog.Trigger>
        <Dialog.Portal>
          <StyledOverlay />
          <Dialog.Content aria-describedby={undefined} asChild>
            <StyledContent>
              <VisuallyHidden>
                <Dialog.Title>Navigation menu</Dialog.Title>
              </VisuallyHidden>
              <CloseButton aria-label="Close navigation menu">
                <X aria-hidden="true" size={32} />
              </CloseButton>

              <MobileNavList>
                <MobileNavItem>
                  <MobileNavLink
                    aria-current={pathname === "/" ? "page" : undefined}
                    href="/"
                    onClick={handleLinkClick}
                  >
                    Home
                  </MobileNavLink>
                </MobileNavItem>

                <MobileGroup
                  isCurrent={isCurrent}
                  label={PLAYGROUND_LABEL}
                  links={LIVE_APPS}
                  onSelect={handleLinkClick}
                  onToggle={() => setPlaygroundOpen((v) => !v)}
                  open={playgroundOpen}
                />
                <MobileGroup
                  isCurrent={isCurrent}
                  label={NEURODIVERSITY_LABEL}
                  links={NEURODIVERSITY}
                  onSelect={handleLinkClick}
                  onToggle={() => setNeurodiversityOpen((v) => !v)}
                  open={neurodiversityOpen}
                  symbol={<InfinitySymbol width={28} />}
                />
                <MobileGroup
                  isCurrent={isCurrent}
                  label="Case Studies"
                  links={CASE_STUDIES}
                  onSelect={handleLinkClick}
                  onToggle={() => setProjectsOpen((v) => !v)}
                  open={projectsOpen}
                />
              </MobileNavList>

              <MobileThemeSection>
                <MobileThemeLabel>Theme</MobileThemeLabel>
                <ThemeToggle />
                <MobileThemeLabel>Sound</MobileThemeLabel>
                <SoundToggle />
              </MobileThemeSection>
            </StyledContent>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </MobileNav>
  );
}

function MobileGroup({
  label,
  symbol,
  links,
  open,
  isCurrent,
  onToggle,
  onSelect,
}: {
  label: string;
  symbol?: ReactNode;
  links: readonly ProjectLink[];
  open: boolean;
  isCurrent: (href: string) => boolean;
  onToggle: () => void;
  onSelect: () => void;
}) {
  return (
    <MobileSection>
      <MobileToggle aria-expanded={open} onClick={onToggle} type="button">
        <span>
          {label} {symbol}
        </span>
        <ChevronDown
          aria-hidden="true"
          data-open={open || undefined}
          size={18}
        />
      </MobileToggle>
      <MobileSub data-open={open || undefined}>
        <MobileSubInner>
          {links.map((link) => (
            <li key={link.slug}>
              <MobileSubLink
                aria-current={isCurrent(link.href) ? "page" : undefined}
                href={link.href}
                onClick={onSelect}
              >
                <MobileSwatch
                  aria-hidden="true"
                  style={{ background: link.accent }}
                />
                {link.title}
              </MobileSubLink>
            </li>
          ))}
        </MobileSubInner>
      </MobileSub>
    </MobileSection>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const MobileNav = styled.div`
  display: flex;
  flex: 1;
  justify-content: flex-end;
  align-items: center;
  gap: 1rem;

  @media (${QUERIES.TABLET_UP}) {
    display: none;
  }
`;

const HamburgerButton = styled.button`
  background: none;
  border: none;
  color: light-dark(var(--color-grey-700), var(--color-grey-100));
  cursor: pointer;
  padding-inline: 0.5rem;
  padding-top: 0.6rem;
  padding-bottom: 0.45rem;
  touch-action: manipulation;

  &:hover {
    color: var(--color-primary-500);
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
    border-radius: 4px;
  }
`;

const StyledOverlay = styled(Dialog.Overlay)`
  background-color: rgba(0, 0, 0, 0.5);
  position: fixed;
  inset: 0;
  animation: fadeFromTransparent 300ms ease;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const StyledContent = styled.div`
  background-color: light-dark(var(--color-grey-50), var(--color-grey-900));
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  height: 100vh;
  /* 20.25rem fits the longest section name and its symbol on one line. The
     cap leaves some page showing beside the menu on the narrowest phones. */
  width: max(75%, min(20.25rem, 100% - 2rem));
  padding: 2rem;
  box-shadow: var(--elevation-lg);
  overscroll-behavior: contain;
  animation: slideInFromRight 300ms ease;
  display: flex;
  flex-direction: column;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const CloseButton = styled(Dialog.Close)`
  position: absolute;
  top: 1.5rem;
  right: 1.5rem;
  background: none;
  border: none;
  color: light-dark(var(--color-grey-700), var(--color-grey-100));
  cursor: pointer;
  touch-action: manipulation;

  &:hover {
    color: var(--color-primary-500);
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
    border-radius: 4px;
  }
`;

const MobileNavList = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  list-style: none;
  margin-top: 3rem;
`;

const MobileNavItem = styled.li`
  border-bottom: 1px solid light-dark(var(--color-grey-200), var(--color-grey-800));
  padding-bottom: 0.5rem;
`;

const MobileNavLink = styled(Link)`
  font-weight: 600;
  font-size: 1.6rem;
  text-decoration: none;
  display: block;
  padding: 0.5rem 0.5rem;
  border-radius: 4px;

  background: linear-gradient(
    to top,
    var(--color-primary-500) 0%,
    var(--color-primary-500) 47%,
    light-dark(var(--color-grey-900), var(--color-grey-100)) 53%,
    light-dark(var(--color-grey-900), var(--color-grey-100)) 100%
  );
  background-size: 100% 200%;
  background-position: 0% 0%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  transition: background-position 1200ms cubic-bezier(0.19, 1, 0.22, 1);

  &:hover,
  &:focus-visible,
  &[aria-current="page"] {
    background-position: 0% 100%;
    transition: background-position 400ms var(--ease-out);
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    &:hover,
    &:focus-visible {
      transition: none;
    }
  }
`;

const MobileSection = styled.li`
  border-bottom: 1px solid light-dark(var(--color-grey-200), var(--color-grey-800));
  padding-bottom: 0.25rem;
  list-style: none;
`;

const MobileToggle = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  text-align: left;
  background: none;
  border: 0;
  cursor: pointer;
  /* No right padding, so the arrow sits under the close button. */
  padding: 0.5rem 0 0.5rem 0.5rem;
  font-family: inherit;
  font-weight: 600;
  font-size: 1.6rem;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
  border-radius: 4px;

  & > svg {
    color: light-dark(var(--color-grey-600), var(--color-grey-300));
    transition: transform 200ms var(--ease-out), color 200ms ease;
  }
  & > svg[data-open] {
    transform: rotate(180deg);
    color: light-dark(var(--color-primary-600), var(--color-primary-400));
  }

  &[aria-expanded="true"] {
    color: light-dark(var(--color-primary-600), var(--color-primary-400));
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    & > svg {
      transition: none;
    }
  }
`;

const MobileSub = styled.div`
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 280ms var(--ease-out);

  &[data-open] {
    grid-template-rows: 1fr;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const MobileSubInner = styled.ul`
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.25rem 0 0.5rem 0.5rem;
  list-style: none;
`;

const MobileSubLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.4rem 0.5rem;
  font-size: 1.15rem;
  font-weight: 500;
  border-radius: 4px;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
  text-decoration: none;

  &:hover,
  &:focus-visible,
  &[aria-current="page"] {
    color: light-dark(var(--color-primary-600), var(--color-primary-400));
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
  }
`;

const MobileSwatch = styled.span`
  flex: 0 0 auto;
  width: 18px;
  height: 18px;
  border-radius: 4px;
  box-shadow:
    inset 0 0 0 1px oklch(100% 0 0 / 0.12),
    0 1px 2px oklch(0% 0 0 / 0.25);
`;

const MobileThemeSection = styled.div`
  margin-top: auto;
  width: 100%;
  display: grid;
  grid-template-columns: auto auto;
  justify-content: start;
  align-items: center;
  gap: 0.75rem 1rem;
  padding-top: 1.5rem;
`;

const MobileThemeLabel = styled.span`
  color: light-dark(var(--color-grey-700), var(--color-grey-100));
  font-size: 1.6rem;
`;
