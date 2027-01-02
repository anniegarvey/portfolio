import { styled } from "next-yak";

/** The top of a printed map, as the page's own heading stays on the screen. */
export function PaperHeading({ children }: { children: string }) {
  return (
    <Heading>
      <h1>My trait map</h1>
      <p>
        {children} A higher score only means that a trait applies more. This is
        for reflection, and can’t diagnose anything.
      </p>
    </Heading>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Heading = styled.div`
  display: none;

  @media print {
    display: block;
  }

  h1 {
    margin-bottom: 4px;
    font-size: 1.5rem;
    line-height: 1.2;
  }

  p {
    font-size: 0.9rem;
    line-height: 1.4;
  }
`;
