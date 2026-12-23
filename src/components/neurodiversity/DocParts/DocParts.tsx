import { styled } from "next-yak";
import type { ReactNode } from "react";
import { CopyLink } from "./CopyLink";

/**
 * A section heading with a stable id and a button to copy a link to it. The
 * row's level lets a link preview find where the section ends.
 */
export function DocHeading({
  id,
  level,
  children,
}: {
  id: string;
  level: 2 | 3;
  children: ReactNode;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <HeadingRow data-doc-heading={level}>
      <Heading id={id}>{children}</Heading>
      <CopyLink id={id} />
    </HeadingRow>
  );
}

/** A glossary entry, for use inside a <dl>. */
export function Term({
  id,
  name,
  children,
}: {
  id: string;
  name: string;
  children: ReactNode;
}) {
  return (
    <TermRow id={id}>
      <TermName>
        <span data-term-name>{name}</span>
        <CopyLink id={id} name={name} />
      </TermName>
      <dd>{children}</dd>
    </TermRow>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const HeadingRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const TermRow = styled.div`
  padding-block: 12px;
  border-top: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
`;

const TermName = styled.dt`
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));
`;
