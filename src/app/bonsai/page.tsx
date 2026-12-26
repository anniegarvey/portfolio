import type { Metadata } from "next";
import { BonsaiPage } from "@/components/bonsai/BonsaiPage";
import { BonsaiProvider } from "@/lib/bonsai/context";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from a page
export const metadata: Metadata = {
  title: "Bonsai Garden",
};

export default function BonsaiRoute() {
  return (
    <BonsaiProvider>
      <BonsaiPage />
    </BonsaiProvider>
  );
}
