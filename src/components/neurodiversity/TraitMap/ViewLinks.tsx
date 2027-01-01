import Link from "next/link";
import { styled } from "next-yak";

const VIEWS = [
  {
    id: "constellation",
    href: "/neurodiversity/trait-map",
    name: "Constellation",
  },
  { id: "all", href: "/neurodiversity/trait-map/all", name: "All traits" },
  {
    id: "sources",
    href: "/neurodiversity/trait-map/sources",
    name: "Sources",
  },
] as const;

/** Switches between the trait map's pages. */
export function ViewLinks({
  current,
}: {
  /** Left out on pages that aren't one of these views. */
  current?: (typeof VIEWS)[number]["id"];
}) {
  return (
    <Nav aria-label="Trait map views">
      {VIEWS.map(({ id, href, name }) => (
        <Link
          aria-current={id === current ? "page" : undefined}
          href={href}
          key={id}
        >
          {name}
        </Link>
      ))}
    </Nav>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Nav = styled.nav`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
  padding-top: 20px;

  a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    border-bottom: 3px solid transparent;
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
  }

  a:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  a[aria-current] {
    border-bottom-color: currentcolor;
    font-weight: 600;
    color: inherit;
  }

  a:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
    border-radius: 4px;
  }
`;
