import type { Metadata } from "next";
import Link from "next/link";
import {
  AboutLayout,
  LinkCard,
  LinkCards,
  Note,
} from "@/components/energy-planner/AboutLayout";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "About Energy Planner",
  description:
    "A free day planner built around spoon theory, designed with ADHD and autism in mind.",
};

export default function AboutPage() {
  return (
    <AboutLayout backTo="planner" title="About Energy Planner">
      <p>
        A free day planner built around spoon theory, designed with ADHD and
        autism in mind. You rate how much energy you have, then plan activities
        to fit it. There&apos;s no account.
      </p>

      <LinkCards>
        <LinkCard href="/energy-planner/about/day" title="How a day works">
          Check in, plan, adjust, tick off
        </LinkCard>
        <LinkCard
          href="/energy-planner/about/energy-types"
          title="Your energy types"
        >
          What each kind of energy means, and making your own
        </LinkCard>
        <LinkCard
          href="/energy-planner/about/hard-to-start"
          title="Hard-to-start tasks"
        >
          First steps, helpers and reminders
        </LinkCard>
        <LinkCard
          href="/energy-planner/about/ideas-repeats-trends"
          title="Ideas, repeats and trends"
        >
          Jotting ideas, repeating activities and the Wellness page
        </LinkCard>
        <LinkCard href="/energy-planner/about/points" title="Points and games">
          What earns points and where to spend them
        </LinkCard>
        <LinkCard href="#install" title="Add it to your home screen">
          Opens like an app and works without internet
        </LinkCard>
        <LinkCard href="/privacy" title="Privacy">
          What stays on your device, and what doesn&apos;t
        </LinkCard>
        <LinkCard href="/energy-planner?intro" title="Watch the intro again">
          The welcome screens
        </LinkCard>
      </LinkCards>

      {/* biome-ignore lint/correctness/useUniqueElementIds: a page used once, and the link card above jumps here */}
      <h2 id="install">Add it to your home screen</h2>
      <p>
        Installed, the planner opens like an app, works without internet, and
        sits where you&apos;ll see it, which makes it easier to remember. On a
        phone, use your browser&apos;s menu and choose &quot;Add to Home
        Screen&quot; or &quot;Install app&quot;. On iPhone, reminders only work
        once it&apos;s on your Home Screen.
      </p>

      <h2>A personal project</h2>
      <Note>
        <p>
          I&apos;ll always try not to break things or lose your data, and
          updates so far have moved old data forward automatically. I can&apos;t
          guarantee that, though, and features may change. If your data matters
          to you, turn on Google Drive backup or export a file now and then in{" "}
          <Link href="/energy-planner/settings">Settings</Link>.
        </p>
      </Note>
      <p>
        Ideas or problems?{" "}
        <Link href="/suggestions">Suggest an improvement</Link>.
      </p>
    </AboutLayout>
  );
}
