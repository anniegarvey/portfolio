import { styled } from "next-yak";

/** The dark title band, shared by project pages and other long reads. */
export const ProjectHeader = styled.div`
  background-color: var(--project-header-bg, var(--color-primary-950));
  color: var(--color-primary-100);
  /* Dark in both themes */
  --focus: var(--color-primary-300);
  padding-top: 56px;
  padding-bottom: 56px;
`;

export const HeaderText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 65ch;
`;

export const ProjectSubtitle = styled.p`
  font-size: var(--text-sm);
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--project-accent, var(--color-primary-400));
  animation: fadeSlideUp 0.5s var(--ease-out) 0ms both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const ProjectTitle = styled.h1`
  font-family: var(--font-tangerine), cursive;
  font-size: clamp(3rem, 7vw, 5rem);
  font-weight: 700;
  line-height: 1;
  color: var(--color-primary-100);
  animation: fadeSlideUp 0.5s var(--ease-out) 80ms both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const ProjectTagline = styled.p`
  font-size: var(--text-body);
  line-height: 1.6;
  color: var(--color-primary-200);
  animation: fadeSlideUp 0.5s var(--ease-out) 160ms both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
