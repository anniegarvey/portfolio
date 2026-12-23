import type { Metadata } from "next";
import { AboutLayout, CtaLink } from "@/components/energy-planner/AboutLayout";
import { RECHECK_AFTER_MINUTES } from "@/lib/energy-planner/capacityReadings";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "How a day works · Energy Planner",
};

export default function DayPage() {
  return (
    <AboutLayout backTo="about" title="How a day works">
      <h2>1. Check in</h2>
      <p>
        Rate how much of each kind of energy you have. Your first reading is a
        starting pace: first readings are often low, so it&apos;s fine to guess.
        After your first finished activity, or {RECHECK_AFTER_MINUTES} minutes,
        the planner offers a recheck. &quot;Still the same&quot; is one tap.
      </p>

      <h2>2. Plan</h2>
      <p>
        Put activities into the zones of your day, such as morning, afternoon or
        evening. Energy shifts through the day, so each zone can have a
        description as a hint for what fits there. Each activity has a rough
        cost for each kind of energy, and the table at the top of the day adds
        them up against what you have.
      </p>
      <p>
        In that table, each row is one kind of energy: tap its icon to see its
        name and how many spoons are left. The striped part of the bar is the
        spoons you felt you had at your last check-in, and the solid part is
        what you&apos;ve planned. The whole bar is 100 spoons, the most of that
        energy you could ever have in a day, so most days it won&apos;t be full.
      </p>

      <h2>3. Adjust</h2>
      <p>
        If the table goes over, move something to tomorrow, or swap in something
        restorative that gives energy back. For a repeating activity, you can
        skip just this one and wait for the next repeat.
      </p>

      <h2>4. Tick off</h2>
      <p>
        Finished activities earn points. Anything left undone waits for you on
        later days, with no rush.
      </p>

      <CtaLink href="/energy-planner">Go to today&apos;s plan</CtaLink>
    </AboutLayout>
  );
}
