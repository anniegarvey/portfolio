// biome-ignore-all lint/correctness/useUniqueElementIds: a page used once, whose sections link to each other
import Link from "next/link";
import { DocHeading, Note, Script } from "../DocParts";
import { SectionLink } from "../LinkPreview";

/** The body of the document, up to the glossary. */
export function Sections() {
  return (
    <>
      <p>
        Anything presented in block-quote is intended as a copy-paste-able
        script to help me respond better in the moment, aiming to follow the
        DESC format, where (D), (E), (S) and (C) mark Describe, Express, Specify
        and Consequence, inspired by the great talk about “Boundaries for a
        healthier work-life balance” organised by Sky’s Body &amp; Mind network
        during Self Care Week 2026. For example, my general disclosure script,
        when comfortable enough to use alongside specific boundary scripts:
      </p>
      <Script>
        I'm recovering from a relapse of the Autistic Burnout that drove my
        lengthy absence earlier this year, so I need to focus on setting some
        more healthy boundaries to allow me to recover and handle my core
        responsibilities.
      </Script>
      <p>
        I know that some of these boundaries may seem strange or unreasonable to
        people with different neurotypes, or different ways of experiencing the
        world; I hope that sharing{" "}
        <SectionLink to="my-neurodiversity-context">
          🧠 My Neurodiversity Context
        </SectionLink>{" "}
        will help foster understanding and compassion for me and for others with
        their own challenges.
      </p>
      <p>
        I’ve enjoyed putting this together, leaning into my{" "}
        <SectionLink to="t-special-interests">special interests</SectionLink> on
        how minds work. It feels like a powerful form of self-advocacy, which I
        found the courage to do because of all the amazing support I’ve had from
        colleagues in the past, both those who have shared their own experiences
        with neurodiversity, and those who have given positive feedback before -
        thank you!
      </p>

      <DocHeading id="my-neurodiversity-context" level={2}>
        🧠 My Neurodiversity Context
      </DocHeading>
      <p>
        I'm{" "}
        <a
          href="https://autism.org/adult-audhd-recognising-autism-and-adhd-later-in-life/"
          rel="noopener"
        >
          AuDHD
        </a>
        , meaning I'm Autistic and ADHD, and I experience many similar
        challenges to those reported by other AuDHD women who weren't diagnosed
        until adulthood. I also have{" "}
        <SectionLink to="t-aphantasia">Aphantasia</SectionLink> with{" "}
        <SectionLink to="t-sdam">SDAM</SectionLink> - bonus! Earlier this year I
        was off work for several months with{" "}
        <SectionLink to="t-autistic-burnout">Autistic Burnout</SectionLink>, and
        I'm now recovering from a relapse. Setting healthy boundaries is one of
        the key recommended recovery strategies.
      </p>

      <DocHeading id="strengths" level={3}>
        Strengths
      </DocHeading>
      <p>
        I learn technical systems quickly and deeply once I understand how they
        fit together. I don't memorise well, so I work out why things work,
        which means I'm good at debugging unfamiliar problems, explaining the
        reasoning behind a design, and spotting where something doesn't fit.
        Give me the context and the why, and I'll get up to speed fast.
      </p>
      <Note>
        Relates to{" "}
        <SectionLink to="t-bottom-up-thinking">Bottom-up thinking</SectionLink>,{" "}
        <SectionLink to="t-monotropism-and-hyperfocus">Monotropism</SectionLink>
        ,{" "}
        <SectionLink to="t-pattern-recognition">
          Pattern recognition
        </SectionLink>{" "}
        and{" "}
        <SectionLink to="t-special-interests">Special interests</SectionLink>
      </Note>
      <p>
        I care a lot about doing right by people: colleagues, customers, and the
        people our systems affect. I notice when something's unfair or when
        someone's struggling, and I'll speak up for them. I value honest, direct
        communication. I'll tell you what I actually think, kindly, and I
        appreciate the same in return. (It's also why I take on gaps nobody else
        is filling, which is part of why these boundaries matter.)
      </p>
      <Note>
        Relates to <SectionLink to="t-empathy">Empathy</SectionLink>,{" "}
        <SectionLink to="t-direct-communication">
          Direct communication
        </SectionLink>{" "}
        and{" "}
        <SectionLink to="t-justice-sensitivity">
          Justice sensitivity
        </SectionLink>
      </Note>

      <DocHeading id="what-im-doing-to-help-myself-beyond-boundaries" level={3}>
        What I’m doing to help myself, beyond boundaries
      </DocHeading>
      <p>
        People often kindly suggest things that might help, so here's what I'm
        already doing. Hopefully it saves us both that conversation!
      </p>
      <ul>
        <li>
          <strong>Utilising all work-provided supports I can find:</strong> I’ve
          spoken to Occupational Health, explored Sky Benefits, Aviva, Wisdom,
          EAP, etc! Most helpful was 8 sessions of talking CBT accessed through
          EAP during first burnout absence, although it explicitly did{" "}
          <em>not</em> cover treatment for neurodiversity-related conditions,
          with Autism and ADHD both listed as not covered, and the therapist
          strongly recommended following up with a neurodiversity specialist
        </li>
        <li>
          <strong>
            Pursuing a private combined Autism &amp; ADHD assessment:
          </strong>{" "}
          NHS adult assessment in Scotland is widely recognised as being in
          crisis, with average waits reportedly over ten years in some areas.
          The Royal College of Psychiatrists calls it a "system-wide crisis". So
          the realistic route is paying thousands privately, then either getting
          a Shared Care agreement with a GP (which mine, like many, doesn't
          offer) or waiting for an NHS diagnosis anyway.{" "}
          <a
            href="https://www.rcpsych.ac.uk/members/devolved-nations/rcpsych-in-scotland/scotland-news/detail/2025/10/02/adhd-and-autism-waiting-lists-hit-crisis-point-as-psychiatrists-demand-urgent-national-plan"
            rel="noopener"
          >
            RCPsych in Scotland
          </a>
        </li>
        <li>
          <strong>Building my own </strong>
          <Link href="/energy-planner">
            <strong>Energy Planner app</strong>
          </Link>{" "}
          using extended Spoon Theory concepts from the{" "}
          <a
            href="https://neurodivergentinsights.com/autistic-burnout-workbook/"
            rel="noopener"
          >
            Autistic Burnout Workbook
          </a>{" "}
          to track capacity of different types of energy (eg Physical, Social,
          Executive Function), build in neurodivergent burnout checks to{" "}
          <SectionLink to="t-interoception-differences">
            help spot relapses
          </SectionLink>{" "}
          and take recovery action earlier, make it easy to capture and plan new
          ideas, and with a points system linked to mini games to make usage
          rewarding enough to stick to it 🎉 It’s free to use, all data kept on
          your device, with optional Google drive integration and minimal data
          stored for Web Push notifications if opted in, you’re welcome to try
          if it sounds useful to you!
        </li>
        <li>
          <strong>
            Trying out an AI coaching app tailored to Autistic Burnout:
          </strong>{" "}
          <a href="https://studio.com/apps/melanie/mind" rel="noopener">
            "Neurodiversity Skills Coach by Melanie Du Preez" on Studio
          </a>{" "}
          - early days but it’s felt pretty helpful so far!
        </li>
        <li>
          <strong>Practicing self-advocacy</strong>, eg by sharing this 💜
        </li>
        <li id="rest-relaxation">
          <strong>Rest, relaxation and resilience best practices:</strong> Daily
          yoga, daily lunchtime {">"}40min walks into blue and green spaces,
          meditation and breathing exercises, sensory helpers like music, gentle
          lights, candles
        </li>
        <li>
          <strong>Lots of research! </strong>Probably obvious from this doc,
          I’ve gone pretty deep into some of these topics and always keep note
          and try out recommendations from others with similar experiences
        </li>
      </ul>

      <DocHeading id="messages-and-urgency" level={2}>
        🔔 Messages and urgency
      </DocHeading>
      <p>
        I keep Do Not Disturb on and reply to messages in batches. I check Slack
        most frequently, at least twice a day, Teams less frequently, and emails
        least frequently.{" "}
        <SectionLink to="t-monotropism-and-hyperfocus">
          Deep focus is one of the main strengths
        </SectionLink>{" "}
        of my AuDHD brain, and it only works with few interruptions. Switching
        between tasks has a{" "}
        <a
          href="https://www.psychologytoday.com/gb/blog/brain-wise/201209/the-true-cost-of-multi-tasking"
          rel="noopener"
        >
          well-documented cost
        </a>{" "}
        for everyone, and{" "}
        <SectionLink to="t-autistic-inertia">
          for me that cost is much higher
        </SectionLink>
        .
      </p>
      <p>
        <strong>If something is genuinely urgent:</strong> call me on Teams. I
        may not be able to answer immediately but it will trigger me to check
        messages and call back if needed. For production or security incidents,
        use the incident process rather than messaging me directly (see{" "}
        <SectionLink to="processes-that-need-an-owner">My role</SectionLink>).
      </p>
      <p id="surprise-urgency">
        <strong>Please avoid surprise urgency where possible.</strong> If I'm
        pulled into an urgent discussion or last-minute ask without warning or
        context, it triggers a{" "}
        <SectionLink to="t-threat-response">threat response</SectionLink> that
        can overwhelm me and make me lose access to my best thinking for a
        while. This ties into{" "}
        <SectionLink to="t-intolerance-of-uncertainty">
          Intolerance of Uncertainty
        </SectionLink>{" "}
        and{" "}
        <SectionLink to="t-everyday-stress-landing-harder">
          Everyday stress landing harder
        </SectionLink>
        . When I'm close to burnout, that can push me over the edge, and it's
        draining even on good days. Earlier visibility helps (see{" "}
        <SectionLink to="meetings">Meetings</SectionLink>), and so do processes
        that don't depend solely on me.
      </p>
      <p>
        <strong>When something urgent lands on me without context</strong>, I'll
        send something like this:
      </p>
      <Script>
        I haven't had any context beforehand on this urgent ask. <em>(D)</em>{" "}
        Being pulled into urgency without warning triggers a threat response for
        me, so I can't think it through properly right now. <em>(E)</em> Could
        you send me a short written summary of what's happened and what you
        need? I'll reply{" "}
        <SectionLink to="t-processing-time">
          as soon as I've processed it
        </SectionLink>
        . If it can't wait, [the incident process / another contact] is the
        quickest route. <em>(S)</em> You'll get a much more useful answer from
        me that way. <em>(C)</em>
      </Script>
      <p>
        <strong>I really appreciate feedback on messages:</strong> in my role, I
        often end up posting messages out to quite large groups, which I find
        pretty difficult, and{" "}
        <SectionLink to="t-rsd">RSD can mean it feels crushing</SectionLink> if
        barely anyone reacts, even with a wee emoji. If you see a message from
        me that seems in any way useful to you, please do give a 👍 to
        acknowledge seeing it if nothing else 🙏
      </p>

      <DocHeading id="meetings" level={2}>
        📆 Meetings
      </DocHeading>

      <DocHeading id="notice-timing-and-context" level={3}>
        Notice, timing and context
      </DocHeading>
      <p>
        Please give me <strong>at least 24 hours' notice</strong> for new
        meetings, and respect my{" "}
        <SectionLink to="blocked-times">blocked times</SectionLink> where you
        can. I check messages in batches, email (including meeting invites)
        least frequently, aiming for about once a day.
      </p>
      <p>Please include a short note on:</p>
      <ul>
        <li>what the meeting is for</li>
        <li>
          what you need from me (a decision, a review, ideas, or just awareness)
        </li>
        <li>anything to read or look at first (docs, code, tickets)</li>
      </ul>
      <p>
        <SectionLink to="t-processing-time">
          I do my best thinking when I can prepare
        </SectionLink>
        . I find it hard to come up with ideas on the spot, under time pressure,
        or while people are talking.
      </p>

      <DocHeading id="blocked-times" level={3}>
        Blocked times
      </DocHeading>
      <p>
        I manage my time using my calendar, and most likely won’t accept a
        meeting that comes in as a conflict without very good reason. Some
        examples of why my calendar might be blocked out are:
      </p>
      <ul>
        <li>I’ve already accepted a meeting in that slot</li>
        <li>
          I work condensed hours to take every other Monday off, marked as Out
          of Office
        </li>
        <li>
          I use early mornings for quieter work before the coffee has kicked in
          and got my brain up to speed enough for live conversations
        </li>
        <li>
          Lunchtime (<SectionLink to="rest-relaxation">walk time!</SectionLink>)
        </li>
        <li>
          Mid-morning and -afternoon breaks are essential; back-to-back meetings
          drain me very quickly, and{" "}
          <SectionLink to="t-interoception-differences">
            I often forget to take breaks without this reminder
          </SectionLink>{" "}
          (also because of{" "}
          <SectionLink to="t-time-blindness">Time blindness</SectionLink>)
        </li>
        <li>
          Friday afternoons have been widely agreed as meeting-free, and I rely
          on this to get some good focus time for deep work
        </li>
      </ul>
      <p>
        <strong>When an invite arrives without enough information:</strong>
      </p>
      <Script>
        Thanks for the invite. It doesn't say what you need from me yet.{" "}
        <em>(D)</em> I do my best thinking when I can prepare, and coming up
        with ideas on the spot or while people are talking is hard for me.{" "}
        <em>(E)</em> Could you let me know, at least a day before, what the
        meeting is for, what you need from me, and anything I should look at
        first (docs, code, tickets)? <em>(S)</em> Then I'll come with ideas
        already worked out, and the meeting will be more productive.{" "}
        <em>(C)</em>
      </Script>
      <p>
        <strong>When a meeting is booked at short notice:</strong>
      </p>
      <Script>
        This has come in with less than 24 hours' notice. <em>(D)</em> I check
        messages in batches and need time to prepare, so I can't give it proper
        attention at short notice. <em>(E)</em> Could we move it to [later
        date], or could you send me the question in writing? <em>(S)</em> That
        way you'll get considered input rather than a rushed reaction.{" "}
        <em>(C)</em>
      </Script>

      <DocHeading id="audio-and-visibility" level={3}>
        Audio and Visibility
      </DocHeading>
      <p>
        In any meeting, in person, hybrid or remote, I can only follow what's
        said if I can hear it clearly and see who's speaking. Because of my{" "}
        <SectionLink to="t-auditory-processing-difficulties">
          auditory processing difficulties
        </SectionLink>
        , poor audio leaves me working flat out just to catch the words, with
        nothing left over for the discussion itself.
      </p>
      <p>
        <strong>💡 What helps:</strong>
      </p>
      <ul>
        <li>
          <strong>Clear audio:</strong> good mics in meeting rooms, and good
          headphones or a headset for anyone joining remotely.
        </li>
        <li>
          <strong>Minimal background noise:</strong> a quiet space, mics muted
          when you're not speaking, and one person talking at a time.
        </li>
        <li>
          <strong>Seeing faces:</strong> cameras on and well lit where possible,
          so I can see speakers' lips and facial expressions.
        </li>
        <li>
          <strong>Written copies of what is said: </strong>visual aids like
          slides are great in real time if they align with what’s being said; AI
          summaries from recordings are often good enough to catch up from.{" "}
          <SectionLink to="t-executive-dysfunction">
            I may miss actions for me if they’re not sent to me in writing.
          </SectionLink>
        </li>
      </ul>
      <p>
        <strong>If I seem to be struggling,</strong> for example tilting my ear
        towards you, frowning, not nodding along, or asking you to repeat
        yourself, I'd really appreciate any effort to improve the setup, or to
        speak a little more slowly and clearly.
      </p>
      <p>
        <strong>When booking or accepting a meeting:</strong>
      </p>
      <Script>
        I find it hard to follow what's said when the audio is poor or I can't
        see the speaker's face. <em>(D)</em> I miss a lot, and the effort of
        keeping up leaves me drained and frustrated. <em>(E)</em> Could we use a
        room with decent AV, and could remote attendees use headsets and turn
        their cameras on where possible? If that isn't possible, could someone
        note the outcomes and decisions and send them to me afterwards?{" "}
        <em>(S)</em> Then I can contribute properly rather than guessing what I
        missed. <em>(C)</em>
      </Script>
      <p>
        <strong>During a meeting where I'm struggling:</strong>
      </p>
      <Script>
        I'm struggling to make out what's being said. Could we adjust the
        [microphone / camera / background noise], or could you speak a little
        more slowly? If not, could someone note the outcomes and decisions and
        send them to me afterwards? Thank you!
      </Script>

      <DocHeading id="joining-in-conversations" level={3}>
        Joining in conversations
      </DocHeading>
      <p>
        I find it hard to find the right times to interject into conversations
        without <SectionLink to="t-rsd">rudely interrupting</SectionLink>, and
        small talk doesn’t come naturally to me. Because of this, I will
        normally only chip in if I think it’s really important, or if nobody
        else does.
      </p>
      <p>
        <strong>💡 What helps:</strong>
      </p>
      <ul>
        <li>
          Ask directly or go round the room if you specifically want my input
        </li>
        <li>
          Support use of the hand-raise button on calls, especially if running
          the meeting
        </li>
        <li>Accept input in writing after the meeting</li>
        <li>Know that me being quiet doesn’t mean I’m not engaged</li>
      </ul>

      <DocHeading id="full-attention" level={3}>
        Full attention
      </DocHeading>
      <p>
        When I'm in a meeting, it has my full attention. I don't answer messages
        or work on the side, and I only take notes where needed, because the
        recorded summary is usually good enough. I often have a{" "}
        <SectionLink to="t-stimming">
          fidget toy in my hands to help me maintain focus
        </SectionLink>
        ; it's not a sign of disinterest or not listening, quite the opposite!
      </p>

      <DocHeading id="declining-a-meeting" level={3}>
        Declining a meeting
      </DocHeading>
      <Script>
        Thanks for the invite. <em>(D)</em> I'm limiting meetings at the moment
        to protect my recovery and focus. <em>(E)</em> I won't attend this one,
        but I'm happy to [review notes and reply in writing / send input
        beforehand / join for the item that needs me]. <em>(S)</em> That way you
        still get my input where it adds value. <em>(C)</em>
      </Script>

      <DocHeading id="asking-me-for-help" level={2}>
        🙋 Asking me for help
      </DocHeading>
      <p>
        Please put everything in your first message. A bare "Hi, have you got a
        minute?" means I have to reply, wait, and switch context twice (see{" "}
        <a href="https://nohello.net/en/" rel="noopener">
          No Hello
        </a>
        ).{" "}
        <SectionLink to="t-literal-thinking">
          The fuller your first message, the faster I can help
        </SectionLink>
        .
      </p>

      <DocHeading id="a-good-request-covers" level={3}>
        A good request covers
      </DocHeading>
      <ul>
        <li>
          <strong>The goal:</strong> what you're trying to achieve overall. A
          Jira link or a short description is enough.
        </li>
        <li>
          <strong>The exact problem:</strong> the specific step you're stuck on,
          with whatever applies:{" "}
          <ul>
            <li>screenshots or recordings</li>
            <li>
              error messages (browser console, server console or elsewhere)
            </li>
            <li>steps to reproduce it</li>
            <li>links to the MR, Jenkins build or similar</li>
            <li>environment and test user details</li>
          </ul>
        </li>
        <li>
          <strong>What you've already tried,</strong> and what happened each
          time. Writing this up often answers the question before you send it!
        </li>
        <li>
          <strong>Who else could help:</strong> who you've already asked, or
          could ask. I'm often a bottleneck. Asking others first is usually
          quicker, and it helps them learn and reduces the bus factor!
        </li>
        <li>
          <strong>Timeline:</strong> how soon you need an answer, and what
          happens if it's delayed.
        </li>
      </ul>
      <p>The full guide: Asking for help effectively.</p>

      <DocHeading id="when-a-request-is-missing-these" level={3}>
        When a request is missing these:
      </DocHeading>
      <Script>
        Thanks for getting in touch. <em>(D)</em> To work out where this fits
        among everything else I'm handling, I need a bit more to go on.{" "}
        <em>(E)</em> Could you tell me what you're trying to achieve, what
        you've already tried, who else you've asked, and how soon you need an
        answer? <em>(S)</em> Then I can give you a proper answer, or try and
        point you to someone better placed. <em>(C)</em>
      </Script>

      <DocHeading id="my-role" level={2}>
        🧩 My role
      </DocHeading>

      <DocHeading id="what-im-responsible-for" level={3}>
        What I'm responsible for
      </DocHeading>
      <p>
        I need clarity on exactly what is and isn't mine. For anything I might
        be asked about but don't own, I need to know who does, by name. This
        relates to{" "}
        <SectionLink to="t-intolerance-of-uncertainty">
          Intolerance of Uncertainty
        </SectionLink>{" "}
        and my tendency to take on more than I can handle if I see a gap and
        nobody else is volunteering! Open questions:
      </p>
      <ul>
        <li>
          <strong>System design:</strong> what the new expectations are in
          practice. The 2 December engineering session said Principal Engineers
          are accountable for system design and make sure it happens, rather
          than doing it all personally.
        </li>
        <li>
          <strong>Tickets:</strong> whether I'm ever expected to create Jira or
          Jira Align tickets, and which types.
        </li>
      </ul>
      <p>
        Single source of truth: Platform Engineering Accountability RACI (in
        Slack), or whatever replaces it.
      </p>

      <DocHeading id="processes-that-need-an-owner" level={3}>
        Processes that need an owner
      </DocHeading>
      <p>
        Two kinds of work land on me by default and cause me a lot of stress:
      </p>
      <ul>
        <li>production incidents</li>
        <li>
          requests for Sirius changes, from within the domain, elsewhere in
          Platforms, or beyond
        </li>
      </ul>
      <p>
        Until each has a clear process and owner, I can only give technical
        insight when asked. I can't own, lead or coordinate them.
      </p>
      <Script>
        This is a [prod incident / Sirius change request], which isn't mine to
        own. <em>(D)</em> These land on me by default, and handling them alone
        isn't sustainable for me right now. <em>(E)</em> Please take it to [the
        incident process / your manager / front door process]. I'm happy to give
        technical insight if whoever picks it up asks me. <em>(S)</em> That will
        get it a more reliable response than depending on me. <em>(C)</em>
      </Script>

      <DocHeading id="line-management" level={3}>
        Line management
      </DocHeading>
      <p>
        I won't take on line management. It relies on skills that drain me
        heavily, many of them linked to{" "}
        <SectionLink to="t-masking">masking</SectionLink>, and it doesn't play
        to my strengths. I also don't believe direct reports would be well
        served, however hard I tried. I've said this each time it has come up,
        and my answer stays the same.
      </p>
      <Script>
        I've seen line management suggested for me again. <em>(D)</em> As I've
        said before, it relies on skills that drain me heavily and don't match
        my strengths, so I can't take it on. <em>(E)</em> Please plan for it to
        sit with someone else. <em>(S)</em> That's better for any direct
        reports, and for the work I do best, including technical mentoring and
        coaching. <em>(C)</em>
      </Script>

      <DocHeading id="skygate" level={3}>
        SkyGate
      </DocHeading>
      <p>
        I can't take on any responsibility for SkyGate. Earlier work on it
        contributed to my first burnout absence and is still very difficult for
        me, and I'm already stretched.
      </p>
      <Script>
        Thanks for thinking of me for this. <em>(D)</em> SkyGate work
        contributed to my burnout earlier this year, and I'm already stretched.{" "}
        <em>(E)</em> I can't take on any SkyGate responsibilities, so please
        [check with my manager / route it elsewhere]. <em>(S)</em> That protects
        the work I'm already responsible for. <em>(C)</em>
      </Script>

      <DocHeading id="prioritising" level={2}>
        🎯 Prioritising
      </DocHeading>
      <p>
        When too many demands arrive at once,{" "}
        <SectionLink to="t-executive-dysfunction">
          I find it very hard to prioritise
        </SectionLink>
        . My attention follows interest more than importance (an{" "}
        <SectionLink to="t-interest-based-nervous-system">
          interest-based nervous system
        </SectionLink>
        ), and when I'm overwhelmed or burned out my brain tends to{" "}
        <SectionLink to="t-autistic-shutdown">shut down</SectionLink> or{" "}
        <SectionLink to="t-demand-avoidance">reject anything new</SectionLink>.
        So as well as limiting what comes in, I sometimes need help from someone
        who can see all of my demands, so I can do well on the agreed top
        priorities.
      </p>
      <p>
        I track most requests, apart from meetings and quick tasks, in Annie's
        Incoming Request Tracker (a basic kanban-style board using a Slack
        List). I order them by priority from time to time, using my manager's
        input. If you've asked me for something, it's probably in there.
      </p>
      <p>
        <strong>When I need help prioritising (to my manager):</strong>
      </p>
      <Script>
        I've got more demands than I can work through right now: Annie's
        Incoming Request Tracker. <em>(D)</em> When it gets like this I find it
        very hard to prioritise, and I'm at risk of shutting down. <em>(E)</em>{" "}
        Could we spend 15 minutes agreeing my top three for the next [week /
        fortnight]? <em>(S)</em> Then I can do those well instead of making slow
        progress on everything. <em>(C)</em>
      </Script>

      <DocHeading id="sensory" level={2}>
        🎧 Sensory
      </DocHeading>
      <p>
        Like many autistic people, I process sensory input differently (
        <a
          href="https://www.autism.org.uk/advice-and-guidance/topics/sensory-differences"
          rel="noopener"
        >
          National Autistic Society on sensory differences
        </a>
        ).
      </p>
      <ul>
        <li>
          <strong>Crowds:</strong> crowded spaces overwhelm me, especially when
          lots of people are standing, moving around and likely to get closer
          than I'm comfortable with. I tense up involuntarily and struggle to
          process anything else.
        </li>
        <li>
          <strong>Sudden input:</strong> loud, unexpected or unexplained noises,
          bright or flickering lights, and unexpected touch (like a tap on the
          shoulder I didn't see coming) or unexpected eye contact are a real
          shock to my nervous system. They can take a surprisingly long time to
          recover from.
        </li>
      </ul>
      <p>
        <strong>💡 What helps:</strong>
      </p>
      <ul>
        <li>
          Get my attention by saying my name or waving in my eye-line, rather
          than touching me.
        </li>
        <li>
          Give me a heads-up about events in busy spaces, and give me as much
          detail as possible about what to expect and exactly when and where to
          meet. Don't take it personally if I join remotely or step out.
        </li>
        <li>
          Don't worry about eye contact: I'm listening even when I'm not looking
          at you.
        </li>
      </ul>

      <DocHeading id="notes-to-myself" level={2}>
        📝 Notes to myself
      </DocHeading>
      <Note>
        Reminders for me. You're welcome to read them: they show what I'm doing
        on my side.
      </Note>

      <DocHeading id="protecting-my-time" level={3}>
        Protecting my time
      </DocHeading>
      <ul>
        <li>
          <strong>Early mornings:</strong> low-energy tasks while the coffee
          kicks in, before I'm ready for live conversations. Core hours of 10am
          to 4pm were agreed for colleagues I work closely with in Leeds, so I
          can align with those.
        </li>
        <li>
          <strong>Breaks:</strong> 15 minutes mid-morning and mid-afternoon,
          away from my desk, thinking about something else. Each day's slots are
          separate recurring series, so I can shift them slightly to fit other
          people's diaries.
        </li>
        <li>
          <strong>Longer blocks</strong> when I need to finish something, or
          need more recovery time.
        </li>
      </ul>

      <DocHeading id="focus" level={3}>
        Focus
      </DocHeading>
      <ul>
        <li>
          Treat loading spinners and short waits as cues for a micro-break, not
          a chance to cram in another task (which usually sidetracks me).
        </li>
        <li>
          Keep a WIP limit on active tasks: enough choice to follow what's
          engaging in the moment, without getting overwhelmed or leaving things
          unfinished for too long.
        </li>
        <li>
          Use <SectionLink to="t-stimming">fidget toys</SectionLink> freely
        </li>
      </ul>

      <DocHeading id="pushback-after-ive-said-no" level={3}>
        Pushback after I've said no
      </DocHeading>
      <Script>
        I understand it's important to you. My answer's the same: [restate the
        boundary in one line]. What I can offer is [alternative].
      </Script>
      <Note>
        Broken-record tip: repeat the same sentence calmly. There's no need to
        find new reasons or explain again.
      </Note>
    </>
  );
}
