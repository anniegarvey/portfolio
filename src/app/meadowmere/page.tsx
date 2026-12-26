import type { Metadata } from "next";
import { MeadowmerePage } from "@/components/meadowmere/MeadowmerePage";
import { MeadowmereProvider } from "@/lib/meadowmere/context";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from a page
export const metadata: Metadata = {
  title: "Meadowmere",
};

export default function MeadowmereRoute() {
  return (
    <MeadowmereProvider>
      <MeadowmerePage />
    </MeadowmereProvider>
  );
}
