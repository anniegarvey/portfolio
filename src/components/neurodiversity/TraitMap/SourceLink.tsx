import { styled } from "next-yak";
import type { Source } from "@/lib/neurodiversity/traitMap/schema";

/** A source's citation, which gets a tick once its link has been visited. */
export function SourceLink({ source }: { source: Source }) {
  const { citation, url } = source;
  return url ? <Anchor href={url}>{citation}</Anchor> : citation;
}

// ─── Styles ─────────────────────────────────────────────────────────────────

/*
 * For privacy, browsers only let :visited change colours. So the tick is always
 * there, in the page's or card's background colour until the link has been visited.
 */
const Anchor = styled.a`
  &&::after {
    /* Not inline, or the link's underline would run on under it */
    display: inline-block;
    /* Takes no space, so it can't wrap onto a line of its own */
    width: 0;
    text-indent: 0.35em;
    content: "✓" / "";
    color: var(
      --card,
      light-dark(var(--color-grey-100), var(--color-grey-900))
    );
  }

  &&:visited {
    color: light-dark(var(--color-grey-600), var(--color-grey-400));
  }

  &&:visited::after {
    color: light-dark(var(--color-secondary-700), var(--color-secondary-300));
  }
`;
