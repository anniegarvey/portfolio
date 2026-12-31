import { loadTraitMap, traitDetails } from "@/lib/neurodiversity/traitMap/load";

// Made at build time, like the trait's page
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return loadTraitMap().traits.map(({ id }) => ({ id }));
}

/** Everything about one trait, for the constellation to show when asked. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const map = loadTraitMap();
  const trait = map.traits.find((item) => item.id === id);
  if (!trait) return new Response(null, { status: 404 });
  return Response.json(traitDetails(map, trait));
}
