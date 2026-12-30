import Link from "next/link";
import { styled } from "next-yak";
import type { SourceGroup } from "@/lib/neurodiversity/traitMap/sources";
import { Prose } from "../DocParts";
import { SourceLink } from "./SourceLink";

/** Every source the trait map cites, by type. */
export function SourceList({ groups }: { groups: SourceGroup[] }) {
  return (
    <Body>
      <p>
        Links you’ve opened from this site turn grey, with a tick. Your browser
        remembers that, so it only works on this device and goes when you clear
        your history.
      </p>
      {groups.map(({ type, name, sources }) => (
        <section aria-labelledby={type} key={type}>
          <h2 id={type}>
            {name} <span>({sources.length})</span>
          </h2>
          <ul>
            {sources.map((source) => (
              <li key={source.id}>
                <SourceLink source={source} />
                <UsedBy>
                  Used in{" "}
                  {source.traits.map(({ id, name: trait }, i) => (
                    <span key={id}>
                      {i > 0 && ", "}
                      <Link href={`/neurodiversity/trait-map/${id}`}>
                        {trait}
                      </Link>
                    </span>
                  ))}
                </UsedBy>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Body>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Body = styled(Prose)`
  display: flex;
  flex-direction: column;
  gap: 32px;
  max-width: 75ch;
  padding-block: 24px 64px;

  h2 {
    margin-bottom: 0.75rem;
    font-size: 1.4rem;
  }

  ul {
    padding: 0;
    list-style: none;
  }

  li {
    margin-bottom: 14px;
  }
`;

const UsedBy = styled.span`
  display: block;
  font-size: 0.95rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;
