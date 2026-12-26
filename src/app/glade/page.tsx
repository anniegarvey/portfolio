import type { Metadata } from "next";
import { GladePage } from "@/components/glade/GladePage";
import { GladeProvider } from "@/lib/glade/context";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from a page
export const metadata: Metadata = {
  title: "Creature Glade",
};

export default function GladeRoute() {
  return (
    <GladeProvider>
      <GladePage />
    </GladeProvider>
  );
}
