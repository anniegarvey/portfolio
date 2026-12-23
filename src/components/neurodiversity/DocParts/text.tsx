import { keyframes, styled } from "next-yak";

export const Note = styled.p`
  font-size: 0.9rem;
  font-style: italic;
`;

/** Words to copy and paste. (D), (E), (S) and (C) go in <em>. */
export const Script = styled.blockquote`
  margin-block: 8px 20px;
  padding: 14px 18px;
  border-left: 4px solid var(--color-primary-500);
  border-radius: 0 10px 10px 0;
  background: light-dark(var(--color-primary-200), var(--color-primary-950));
  color: light-dark(var(--color-grey-800), var(--color-grey-100));

  em {
    font-size: 0.85em;
    font-style: normal;
    font-weight: 700;
    color: light-dark(var(--color-orange-800), var(--color-orange-300));
  }
`;

const flashTarget = keyframes`
  0%, 40% {
    background: light-dark(var(--color-orange-100), var(--color-orange-950));
  }
`;

/** Text styles for a document, shared by the page and its link previews. */
export const Prose = styled.div`
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
  overflow-wrap: break-word;

  h2,
  h3 {
    color: light-dark(var(--color-grey-900), var(--color-grey-100));
    line-height: 1.25;
    text-wrap: balance;
  }

  h2 {
    font-size: 1.6rem;
  }

  h3 {
    font-size: 1.2rem;
  }

  [data-doc-heading] {
    margin-block: 1.75rem 0.5rem;
  }

  [data-doc-heading="2"] {
    margin-top: 3rem;
  }

  [data-doc-heading]:first-child {
    margin-top: 0;
  }

  p,
  ul {
    margin-bottom: 1rem;
  }

  ul {
    padding-left: 1.25em;
  }

  li {
    margin-block: 0.35rem;
  }

  li::marker {
    color: light-dark(var(--color-primary-600), var(--color-primary-400));
  }

  strong {
    font-weight: 600;
    color: light-dark(var(--color-grey-900), var(--color-grey-100));
  }

  a strong {
    color: inherit;
  }

  a:not([href^="#"]) {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  a:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
    border-radius: 3px;
  }

  /* Lands clear of the top edge, and shows which part was linked to. */
  [id] {
    scroll-margin-top: 24px;
  }

  [id]:target {
    border-radius: 4px;
    animation: ${flashTarget} 2.2s ease-out;
  }

  [id]:focus {
    outline: none;
  }

  @media (prefers-reduced-motion: reduce) {
    [id]:target {
      animation: none;
      background: light-dark(var(--color-orange-100), var(--color-orange-950));
    }
  }
`;
