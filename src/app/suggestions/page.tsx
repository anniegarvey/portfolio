import type { Metadata } from "next";
import { styled } from "next-yak";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { PageHeader, PageTitle } from "@/components/PageHeader";
import { SuggestionForm } from "./SuggestionForm";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from layout
export const metadata: Metadata = {
  title: "Suggest an Improvement",
  description: "Suggest an improvement for this site.",
};

export default async function SuggestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { from } = await searchParams;

  return (
    <MaxWidthWrapper>
      <PageHeader>
        <PageTitle>Suggest an Improvement</PageTitle>
      </PageHeader>
      <Intro>
        Got an idea to make this site better? Describe it below and it goes
        straight to Annie as a GitHub issue. No account needed.
      </Intro>
      <SuggestionForm from={typeof from === "string" ? from : undefined} />
    </MaxWidthWrapper>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Intro = styled.p`
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
  max-width: 40rem;
  margin-inline: auto;
  margin-bottom: 1.5rem;
`;
