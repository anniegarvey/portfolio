import type { Metadata } from "next";
import Link from "next/link";
import { styled } from "next-yak";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { PageHeader, PageTitle } from "@/components/PageHeader";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from layout
export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How the Energy Planner, games and trait map on this site handle your data.",
};

export default function PrivacyPage() {
  return (
    <MaxWidthWrapper>
      <PageHeader>
        <PageTitle>Privacy</PageTitle>
      </PageHeader>
      <Content>
        <Updated>Last updated 2 January 2027</Updated>
        <p>
          The Energy Planner, the games and the trait map on this site keep your
          data in your own browser. There are no accounts and no tracking
          cookies, and the only analytics is an anonymous count of planner
          visits.
        </p>

        <h2>What stays on your device</h2>
        <p>
          Everything you enter, such as activities, day plans, energy readings,
          wellness check-ins, points and game progress, is stored in your
          browser on your device. It isn&apos;t sent to this site&apos;s server.
          Clearing your browser data deletes it, so use a backup if you want to
          keep it.
        </p>
        <p>
          Your answers on the trait map stay in your browser too, and are never
          sent to this site&apos;s server or counted. They&apos;re left out of
          the planner&apos;s backups, including Google Drive. The trait
          map&apos;s Save or share menu can export, import and delete them.
        </p>
        <p>
          If you choose to share your trait map as a link, your answers are in
          the link itself, in a part that browsers don&apos;t send to this site.
          Anyone who has the link can read them, including whichever app you
          send it with.
        </p>

        <h2>Google Drive backup (optional)</h2>
        <p>
          If you connect Google Drive, your browser saves a copy of your data to
          a hidden app folder in your own Drive. The app asks only for access to
          that folder, so it can&apos;t see any of your other files. Your data
          goes straight from your browser to Google and never passes through
          this site&apos;s server. The sign-in token stays in your browser and
          expires after an hour.
        </p>
        <p>
          Disconnect in the planner&apos;s Backup panel to stop backing up. To
          delete the backup itself, open Google Drive settings, choose Manage
          apps, and delete the Energy Planner&apos;s hidden app data.
        </p>
        <p>
          The use and transfer of information received from Google APIs keeps to
          the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>

        <h2>Push reminders (optional)</h2>
        <p>
          If you turn on reminders, your browser sends this site&apos;s server
          the times and names of your next 30 days of reminders, along with a
          push address from your browser&apos;s push service. They&apos;re
          stored in a database run by Upstash in Frankfurt, only so the
          reminders can be sent on time, and aren&apos;t linked to your name or
          any account. Each reminder is deleted once it&apos;s sent, and the
          rest are deleted automatically 35 days after you last opened the
          planner.
        </p>

        <h2>Visit counts</h2>
        <p>
          Each time you open the planner, your browser sends this site&apos;s
          server a short note so it can count visits. The note says whether
          you&apos;ve opened the planner before in this browser, whether
          it&apos;s installed as an app, your device type (phone, tablet or
          desktop), your browser&apos;s name and language, and the website you
          came from, if any (just its domain). Your browser keeps a small marker
          so it can tell a first visit from a return one.
        </p>
        <p>
          The note has no identifier, no IP address and nothing you&apos;ve
          entered, so visits can&apos;t be linked to you or to each other.
          It&apos;s written to the server&apos;s logs, which are kept only for a
          short time. The number of visits each day is also saved in the Upstash
          database, split only by first or return visit, device type and whether
          the planner is installed.
        </p>

        <h2>Hosting</h2>
        <p>
          The site is hosted by Render in Frankfurt. Like any web server, it may
          keep standard request logs, such as IP addresses and browser types,
          for a short time for security and troubleshooting.
        </p>

        <h2>Suggestions</h2>
        <p>
          The <Link href="/suggestions">Suggest an Improvement</Link> form opens
          a pre-filled GitHub issue in a new tab. Nothing is sent until you
          submit it on GitHub, where it&apos;s public and linked to your GitHub
          account.
        </p>

        <h2>Changes and questions</h2>
        <p>
          If any of this changes, this page will be updated. For questions, use
          the <Link href="/suggestions">Suggest an Improvement</Link> form.
        </p>
      </Content>
    </MaxWidthWrapper>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Content = styled.div`
  max-width: 40rem;
  margin-inline: auto;
  margin-bottom: 3rem;
  color: var(--ink-muted);

  h2 {
    margin-top: 2rem;
    margin-bottom: 0.5rem;
    font-size: var(--text-xl);
    color: var(--ink);
  }

  p {
    margin-bottom: 1rem;
  }

  a {
    text-decoration: underline;
  }
`;

const Updated = styled.p`
  font-size: var(--text-sm);
`;
