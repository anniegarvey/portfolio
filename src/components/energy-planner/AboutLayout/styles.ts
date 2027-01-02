import Link from "next/link";
import { styled } from "next-yak";

export const LinkCards = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: 12px;
  margin-block: 1rem 1.5rem;
`;

export const Note = styled.div`
  margin-block: 0.5rem 1rem;
  padding: 12px 16px;
  border-left: 3px solid var(--color-primary-600);
  border-radius: 0 var(--radius-lg) var(--radius-lg) 0;
  background: light-dark(var(--color-primary-50), var(--tint-callout));

  p:last-child {
    margin-bottom: 0;
  }
`;

/** The button at the end of a page that goes to the part of the planner it describes. */
export const CtaLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  margin-top: 1rem;
  padding: 0 18px;
  border-radius: var(--radius-md);
  background: var(--color-primary-600);
  color: white;
  font-weight: 600;
  text-decoration: none;

  &:hover {
    background: var(--color-primary-700);
  }
`;
