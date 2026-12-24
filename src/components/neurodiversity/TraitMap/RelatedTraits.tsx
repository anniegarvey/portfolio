"use client";

import { styled } from "next-yak";
import type { RelatedTrait } from "@/lib/neurodiversity/traitMap/explore";
import { DraftsToggle } from "./DraftsToggle";
import { TraitLink, TraitList } from "./TraitLink";
import { useShowDrafts } from "./useShowDrafts";

/** Links to connected traits, leaving out drafts unless they're chosen. */
export function RelatedTraits({ related }: { related: RelatedTrait[] }) {
  const [showDrafts] = useShowDrafts();
  const shown = related.filter(
    ({ status }) => showDrafts || status === "reviewed",
  );
  return (
    <Stack>
      <DraftsToggle
        count={related.filter(({ status }) => status === "draft").length}
      />
      <TraitList>
        {shown.map((trait) => (
          <TraitLink key={trait.id} label={trait.relation} trait={trait} />
        ))}
      </TraitList>
    </Stack>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Stack = styled.div`
  display: grid;
  gap: 12px;
`;
