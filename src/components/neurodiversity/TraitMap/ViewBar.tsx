import { styled } from "next-yak";
import { MapMenu } from "./MapMenu";
import { SharedBar } from "./SharedBar";
import { ViewLinks } from "./ViewLinks";

/** The tabs and menu above a view of the visitor's own map. */
export function ViewBar({ current }: { current: "list" | "lines" }) {
  return (
    <div data-no-print>
      <Row>
        <ViewLinks current={current} />
        <MapMenu />
      </Row>
      {current === "lines" && <SharedBar />}
    </div>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Row = styled.div`
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  padding-block: 20px var(--space-2);

  nav {
    flex: 1;
    padding-top: 0;
  }

  /* The menu follows on from the last view, to save a row */
  @media (max-width: 600px) {
    flex-wrap: wrap;
    gap: 4px var(--space-3);

    nav {
      display: contents;
    }
  }
`;
