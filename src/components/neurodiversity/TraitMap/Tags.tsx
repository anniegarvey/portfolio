import { styled } from "next-yak";
import {
  EVIDENCE_LEVELS,
  type Evidence,
} from "@/lib/neurodiversity/traitMap/explore";

/** A neurotype and how official its link is, in words and in the outline. */
export function EvidenceTag({
  evidence,
  neurotype,
}: {
  evidence: Evidence;
  neurotype?: string;
}) {
  const { label } = EVIDENCE_LEVELS[evidence];
  return (
    <Tag data-evidence={evidence}>
      {neurotype ? `${neurotype}: ${label.toLowerCase()}` : label}
    </Tag>
  );
}

export function DraftTag() {
  return <Draft>Draft</Draft>;
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Tag = styled.span`
  display: inline-block;
  flex-shrink: 0;
  padding: 1px 10px;
  border: 1.5px solid light-dark(var(--color-primary-600), var(--color-primary-400));
  border-radius: 99px;
  font-size: 0.8rem;
  font-weight: 500;
  line-height: 1.6;
  color: light-dark(var(--color-primary-800), var(--color-primary-200));

  &[data-evidence="diagnostic"] {
    background: light-dark(var(--color-primary-700), var(--color-primary-300));
    border-color: light-dark(var(--color-primary-700), var(--color-primary-300));
    color: light-dark(white, var(--color-primary-950));
  }

  &[data-evidence="reported"] {
    border-style: dashed;
  }
`;

const Draft = styled.span`
  display: inline-block;
  flex-shrink: 0;
  padding: 1px 8px;
  border-radius: 4px;
  font-size: 0.8rem;
  font-weight: 500;
  line-height: 1.6;
  background: light-dark(var(--color-orange-200), var(--color-orange-950));
  color: light-dark(var(--color-orange-900), var(--color-orange-200));
`;
