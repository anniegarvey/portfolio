"use client";

import { styled } from "next-yak";
import { useEffect, useState } from "react";
import { QUERIES } from "@/lib/constants";

/** How far below the top edge a heading counts as the one being read. */
const READING_LINE_PX = 140;

/** Links to a document's sections, marking the one being read. */
export function SectionNav({
  sections,
}: {
  sections: readonly { id: string; label: string }[];
}) {
  const [currentId, setCurrentId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const headings = sections
      .map(({ id }) => document.getElementById(id))
      .filter((el) => el !== null);
    const observer = new IntersectionObserver(
      () => {
        const passed = headings.filter(
          (h) => h.getBoundingClientRect().top < READING_LINE_PX,
        );
        setCurrentId(passed.at(-1)?.id);
      },
      { rootMargin: `-${READING_LINE_PX}px 0px 0px 0px` },
    );
    for (const heading of headings) observer.observe(heading);
    return () => observer.disconnect();
  }, [sections]);

  return (
    <Nav aria-label="On this page">
      <List>
        {sections.map(({ id, label }) => (
          <li key={id}>
            <NavLink
              aria-current={id === currentId ? "location" : undefined}
              href={`#${id}`}
            >
              {label}
            </NavLink>
          </li>
        ))}
      </List>
    </Nav>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Nav = styled.nav`
  @media (${QUERIES.DESKTOP_UP}) {
    position: sticky;
    top: 24px;
    max-height: calc(100vh - 48px);
    overflow-y: auto;
  }
`;

const List = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  list-style: none;

  @media (${QUERIES.DESKTOP_UP}) {
    flex-direction: column;
    gap: 2px;
  }
`;

const NavLink = styled.a`
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 6px 14px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-700));
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 500;
  line-height: 1.3;
  color: light-dark(var(--color-grey-700), var(--color-grey-200));

  &:hover,
  &[aria-current] {
    background: light-dark(var(--color-primary-200), var(--color-primary-950));
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
  }

  &[aria-current] {
    font-weight: 600;
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: -2px;
  }

  @media (${QUERIES.DESKTOP_UP}) {
    min-height: 40px;
    border: 0;
  }
`;
