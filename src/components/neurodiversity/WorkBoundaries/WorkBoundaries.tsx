// biome-ignore-all lint/correctness/useUniqueElementIds: a page used once, whose sections link to each other
import { styled } from "next-yak";
import type { CSSProperties } from "react";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import {
  HeaderText,
  ProjectHeader,
  ProjectSubtitle,
  ProjectTagline,
  ProjectTitle,
} from "@/components/ProjectPage";
import { QUERIES } from "@/lib/constants";
import { Prose } from "../DocParts";
import { LinkPreviewProvider, SectionLink } from "../LinkPreview";
import { SectionNav } from "../SectionNav";
import { Sections } from "./Sections";
import { Terms } from "./Terms";

const SECTIONS = [
  { id: "my-neurodiversity-context", label: "My Neurodiversity Context" },
  { id: "messages-and-urgency", label: "Messages and urgency" },
  { id: "meetings", label: "Meetings" },
  { id: "asking-me-for-help", label: "Asking me for help" },
  { id: "my-role", label: "My role" },
  { id: "prioritising", label: "Prioritising" },
  { id: "sensory", label: "Sensory" },
  { id: "notes-to-myself", label: "Notes to myself" },
  { id: "terms", label: "Terms I use" },
] as const;

export function WorkBoundaries() {
  return (
    <LinkPreviewProvider>
      <main>
        <ProjectHeader
          style={{ "--doc-link": "currentColor" } as CSSProperties}
        >
          <MaxWidthWrapper padding="24px">
            <HeaderText>
              <ProjectSubtitle>Neurodiversity</ProjectSubtitle>
              <ProjectTitle>Annie’s Boundaries</ProjectTitle>
              <ProjectTagline>
                I'm recovering from Autistic Burnout, and coming to terms with
                recently discovered ADHD. These boundaries will help me
                establish a “new normal” to allow me to recover, keep the job
                sustainable, and add the most value where my{" "}
                <SectionLink to="strengths">strengths</SectionLink> are. Thank
                you for reading, and for helping me stick to them. 💜
              </ProjectTagline>
            </HeaderText>
            <Glance aria-labelledby="at-a-glance">
              <h2 id="at-a-glance">👀 At a glance</h2>
              <ol>
                <li>
                  <SectionLink to="messages-and-urgency">
                    <strong>I reply to messages in batches</strong>
                  </SectionLink>
                  <strong>,</strong> checking Slack at least twice a day, Teams
                  less, emails least, with Do Not Disturb always on. I really
                  appreciate emoji feedback on my messages 👍
                </li>
                <li>
                  <SectionLink to="surprise-urgency">
                    <strong>Please minimise urgent and last-minute asks</strong>
                  </SectionLink>
                  <strong>.</strong> Being pulled into something urgent without
                  warning triggers a threat response that can overwhelm me.
                </li>
                <li>
                  <SectionLink to="notice-timing-and-context">
                    <strong>Meeting invites</strong>
                  </SectionLink>
                  <strong>
                    : 24 hours' notice, respect my blocked times, and a note on
                    what you need from me.
                  </strong>{" "}
                  I do my best thinking when I can prepare.
                </li>
                <li>
                  <SectionLink to="audio-and-visibility">
                    <strong>
                      Meetings need good audio and visibility of speakers’ faces
                    </strong>
                  </SectionLink>
                  <strong>,</strong> or someone to send me the outcomes
                  afterwards.
                </li>
                <li>
                  <SectionLink to="joining-in-conversations">
                    <strong>Joining in conversations</strong>
                  </SectionLink>
                  : it can be tough to find gaps, avoid interrupting, and do
                  small talk.
                </li>
                <li>
                  <SectionLink to="asking-me-for-help">
                    <strong>When you ask for help</strong>
                  </SectionLink>
                  <strong>, put all the context in your first message,</strong>{" "}
                  including what you've tried, who else you've asked, and by
                  when.
                </li>
                <li>
                  <SectionLink to="my-role">
                    <strong>Some things aren't mine to take on</strong>
                  </SectionLink>
                  <strong>:</strong> line management, SkyGate, and owning prod
                  incidents or Sirius change requests.
                </li>
                <li>
                  <SectionLink to="prioritising">
                    <strong>
                      When lots lands at once, I may need help prioritising
                    </strong>
                  </SectionLink>
                  <strong>.</strong> I track requests in a Slack list, so if
                  you've asked me for something, it's probably in there.
                </li>
                <li>
                  <SectionLink to="sensory">
                    <strong>Say my name rather than tapping my shoulder</strong>
                  </SectionLink>
                  <strong>,</strong> and give me as much detail as possible
                  ahead of events in busy spaces.
                </li>
              </ol>
            </Glance>
          </MaxWidthWrapper>
        </ProjectHeader>
        <MaxWidthWrapper padding="24px">
          <Columns>
            <SectionNav sections={SECTIONS} />
            <Prose>
              <Hint>
                Dotted links show a preview of the part they point to: hover
                over one, or tap it on a touchscreen.
              </Hint>
              <Sections />
              <Terms />
            </Prose>
          </Columns>
        </MaxWidthWrapper>
      </main>
    </LinkPreviewProvider>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Glance = styled.section`
  margin-top: 40px;
  padding: 20px 24px 12px;
  border-radius: var(--radius-lg);
  background: var(--color-primary-900);

  h2 {
    font-size: var(--text-lg);
  }

  ol {
    list-style: none;
    counter-reset: glance;
  }

  li {
    counter-increment: glance;
    position: relative;
    padding: 10px 0 10px 2.2em;
    font-size: var(--text-md);
    line-height: 1.5;
  }

  li + li {
    border-top: 1px solid var(--color-primary-800);
  }

  li::before {
    content: counter(glance);
    position: absolute;
    left: 0;
    font-size: var(--text-lg);
    font-weight: 700;
    line-height: 1.2;
    color: var(--color-orange-300);
  }

  strong {
    font-weight: 600;
  }
`;

const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 32px;
  padding-block: 32px 64px;

  @media (${QUERIES.DESKTOP_UP}) {
    grid-template-columns: 200px minmax(0, 1fr);
    align-items: start;
    gap: 48px;
  }
`;

const Hint = styled.p`
  font-size: var(--text-sm);
`;
