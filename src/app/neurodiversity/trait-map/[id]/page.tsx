import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TraitPage } from "@/components/neurodiversity/TraitMap";
import { loadTraitMap } from "@/lib/neurodiversity/traitMap/load";

interface PageProps {
  params: Promise<{ id: string }>;
}

// The data files are only read at build time
// biome-ignore lint/style/useComponentExportOnlyModules: Next.js route setting
export const dynamicParams = false;

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js route setting
export function generateStaticParams() {
  return loadTraitMap().traits.map(({ id }) => ({ id }));
}

async function findTrait(params: PageProps["params"]) {
  const { id } = await params;
  const map = loadTraitMap();
  const trait = map.traits.find((item) => item.id === id);
  return trait ? { trait, map } : notFound();
}

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { trait } = await findTrait(params);
  return {
    title: trait.name,
    description: trait.subtitle,
    // Unlisted until launch
    robots: { index: false, follow: false },
  };
}

export default async function TraitRoute({ params }: PageProps) {
  return <TraitPage {...(await findTrait(params))} />;
}
