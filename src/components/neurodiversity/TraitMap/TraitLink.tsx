import Link from "next/link";
import { styled } from "next-yak";
import type { ReactNode } from "react";
import { DraftTag } from "./Tags";

/** Holds TraitLinks. */
export function TraitList({ children }: { children: ReactNode }) {
  return <List>{children}</List>;
}

/** One trait in a list: its name links to its page. */
export function TraitLink({
  trait,
  label,
  children,
}: {
  trait: { id: string; name: string; subtitle: string; status: string };
  /** Shown beside the name, such as "Overview". */
  label?: string;
  children?: ReactNode;
}) {
  return (
    <Item>
      <NameRow>
        <Link href={`/neurodiversity/trait-map/${trait.id}`}>{trait.name}</Link>
        {label && <Label>{label}</Label>}
        {trait.status === "draft" && <DraftTag />}
      </NameRow>
      <Subtitle>{trait.subtitle}</Subtitle>
      {children}
    </Item>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const List = styled.ul`
  /* Doubled to win over the list and paragraph styles of a trait's page */
  && {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  && li,
  && p {
    margin: 0;
  }
`;

const Item = styled.li`
  position: relative;
  padding: 14px 12px;
  border-top: 1px solid light-dark(var(--color-grey-300), var(--color-grey-700));

  &:hover {
    background: light-dark(var(--color-primary-100), var(--color-grey-800));
  }
`;

const NameRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;

  a {
    font-weight: 600;
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  /* The whole row is the target, without the link's name growing to match. */
  a::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 6px;
  }

  a:focus-visible {
    outline: none;
  }

  a:focus-visible::after {
    outline: 2px solid var(--color-primary-400);
    outline-offset: -2px;
  }
`;

const Label = styled.span`
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Subtitle = styled.p`
  font-size: 1rem;
  line-height: 1.5;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;
