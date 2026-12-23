import type { Metadata } from "next";
import { AboutLayout, CtaLink } from "@/components/energy-planner/AboutLayout";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "Ideas, repeats and trends · Energy Planner",
};

export default function IdeasRepeatsTrendsPage() {
  return (
    <AboutLayout backTo="about" title="Ideas, repeats and trends">
      <h2>Jotting ideas</h2>
      <p>
        Type an idea into the box at the top of the plan and press Enter. Only
        the name is saved, so it&apos;s quick to get out of your head. Ideas
        wait under &quot;Waiting to be planned&quot; until you drag one into a
        zone. Until you give an idea an energy cost it shows &quot;No cost
        yet&quot;, and the table can&apos;t count it. Tap its name to add one.
      </p>

      <h2>Repeating activities</h2>
      <p>
        In the activity form, tick &quot;Repeat this activity&quot; and choose
        how often, and the next day it&apos;s due. It then shows up on each day
        it&apos;s due without you planning it. A missed repeat waits for the
        next one, unless you tick &quot;Carry over if missed&quot;: then it
        waits with the leftovers from earlier days until you do it or skip it.
      </p>

      <h2>Your trends</h2>
      <p>
        The Wellness page, linked at the top of the plan, shows your wellness
        check answers over time. It also has a chart for each energy type over
        the last 30 days: your starting pace, your latest reading and the energy
        you used, with what changed it when you rechecked.
      </p>

      <CtaLink href="/energy-planner/wellness">See your trends</CtaLink>
    </AboutLayout>
  );
}
