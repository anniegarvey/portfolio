import type { Metadata } from "next";
import { AboutLayout, CtaLink } from "@/components/energy-planner/AboutLayout";
import { HardToStartRule } from "./HardToStartRule";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "Hard-to-start tasks · Energy Planner",
};

export default function HardToStartPage() {
  return (
    <AboutLayout backTo="about" title="Hard-to-start tasks">
      <HardToStartRule />

      <h2>What it offers</h2>
      <ul>
        <li>
          A tiny first step, like &quot;open the laptop&quot;, shown on the
          card.
        </li>
        <li>A time to begin, with an optional reminder.</li>
        <li>
          Helpers such as music or coffee. Activities that share a helper can go
          back to back, to make switching between them easier.
        </li>
      </ul>

      <h2>Reminders on your phone</h2>
      <p>
        Reminders need notification permission. On iPhone they only work once
        the planner is on your Home Screen. Having it there also makes it easier
        to remember to open, and it works without internet.
      </p>

      <CtaLink href="/energy-planner/settings">
        Open hard-to-start settings
      </CtaLink>
    </AboutLayout>
  );
}
