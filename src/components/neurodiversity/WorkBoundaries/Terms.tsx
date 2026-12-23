// biome-ignore-all lint/correctness/useUniqueElementIds: a page used once, whose sections link to each other
import { DocHeading, Term } from "../DocParts";
import { SectionLink } from "../LinkPreview";

/** The glossary that the rest of the document links into. */
export function Terms() {
  return (
    <>
      <DocHeading id="terms" level={2}>
        Terms I use, with explainers (a small subset of the neurodivergent
        traits/experiences I have!)
      </DocHeading>
      <dl>
        <Term id="t-alexithymia" name="Alexithymia">
          Difficulty noticing, identifying and putting words to your own
          emotions. It's much more common in autistic people, at around half,
          and it's also more common with ADHD. It's closely linked with{" "}
          <SectionLink to="t-interoception-differences">
            interoception
          </SectionLink>
          , because emotions show up as body signals first. For me, "How are you
          feeling?" can be genuinely hard to answer in the moment, and I may
          only work out later that something affected me.{" "}
          <a
            href="https://www.simplypsychology.org/autism-and-alexithymia.html"
            rel="noopener"
          >
            Alexithymia and autism (Simply Psychology)
          </a>{" "}
          ·{" "}
          <a
            href="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6331035/"
            rel="noopener"
          >
            Alexithymia in autism (research review)
          </a>
        </Term>
        <Term id="t-aphantasia" name="Aphantasia">
          Having little to no mental imagery. For me it’s total, except when
          dreaming. It’s hard not to feel like I’m missing out on controlling my
          own movie theatre, but it can also have benefits, like a more abstract
          thinking style which I think helps me excel in tech.{" "}
          <a href="https://aphantasia.com/guide" rel="noopener">
            Aphantasia Network guide
          </a>
        </Term>
        <Term
          id="t-auditory-processing-difficulties"
          name="Auditory processing difficulties"
        >
          Many autistic adults find it hard to follow speech when the audio is
          poor, there's background noise, or several people are talking, even
          with normal hearing. ADHD can add to this, because listening in those
          conditions takes extra effort and attention. Unfamiliar accents add to
          the effort for everyone, and the effect is strongest combined with
          noise or poor audio. For me, that combination can make speech nearly
          impossible to follow, though it gets easier as I get to know someone's
          voice.{" "}
          <a
            href="https://evidence.nihr.ac.uk/alert/better-understanding-of-autistic-peoples-listening-difficulties-could-improve-their-wellbeing/"
            rel="noopener"
          >
            Autistic adults' listening difficulties (NIHR)
          </a>{" "}
          ·{" "}
          <a
            href="https://pubs.asha.org/doi/10.1044/2019_JSLHR-H-19-0134"
            rel="noopener"
          >
            Extra listening effort with ADHD (study abstract)
          </a>{" "}
          ·{" "}
          <a
            href="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4122174/"
            rel="noopener"
          >
            Why accents take more effort to understand
          </a>
        </Term>
        <Term id="t-autistic-burnout" name="Autistic burnout">
          Long-lasting (typically three months or more) exhaustion, often with a
          temporary loss of skills, that builds up when demands outweigh support
          for a long time. It isn't the same as depression or ordinary work
          burnout. For me, it first hit in December 2025, and left me struggling
          to function at home, let alone work, for over 5 months.{" "}
          <a
            href="https://www.autism.org.uk/learn/knowledge-hub/professional-practice/autistic-burnout"
            rel="noopener"
          >
            National Autistic Society Burnout explainer
          </a>{" "}
          ·{" "}
          <a
            href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7313636"
            rel="noopener"
          >
            the 2020 research paper that defined it
          </a>
        </Term>
        <Term id="t-autistic-inertia" name="Autistic inertia">
          Difficulty starting, stopping or switching tasks, even ones you want
          to do. It's a term from the autistic community, and research on it has
          only recently begun. It isn't laziness or lack of motivation. It can
          also work the other way: once I'm going, it's hard to stop. For me,
          it's part of why context switching costs so much, and why a clean
          handover between tasks helps more than a quick "can you just…".{" "}
          <a
            href="https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.631596/full"
            rel="noopener"
          >
            First-hand accounts of autistic inertia (2021 study)
          </a>{" "}
          ·{" "}
          <a
            href="https://autismunderstood.co.uk/autistic-differences/autistic-inertia/"
            rel="noopener"
          >
            What autistic inertia is (Autism Understood)
          </a>
        </Term>
        <Term id="t-autistic-shutdown" name="Autistic shutdown">
          An involuntary response to overload, when the brain pulls back to
          cope. Someone in shutdown may go quiet, withdraw, or find it hard to
          speak, think or take anything new in. It's short-term, unlike burnout,
          though it happens more often{" "}
          <SectionLink to="t-autistic-burnout">
            when someone is near burnout
          </SectionLink>
          . For me, it can mean struggling to formulate words beyond Yes/No,
          feeling like I'm screaming in my head but unable to express anything,
          or rejecting anything new until I've had time to recover. The kindest
          response is space and no extra demands.{" "}
          <a
            href="https://reframingautism.org.au/all-about-autistic-shutdown-guide-for-allies/"
            rel="noopener"
          >
            Autistic shutdowns: a guide for allies (Reframing Autism)
          </a>{" "}
          ·{" "}
          <a
            href="https://journals.sagepub.com/doi/full/10.1089/aut.2024.0193"
            rel="noopener"
          >
            How autistic adults describe shutdowns (2025 study)
          </a>
        </Term>
        <Term id="t-bottom-up-thinking" name="Bottom-up thinking">
          Building understanding from specific details up into a model of the
          whole, rather than starting from the big picture or a rule to follow.
          It's often described as common in autistic people. It can be slower at
          the start, but once the model is built, new information slots straight
          in. For me, it's why I ask for the context and the "why", and why I'm
          good at debugging unfamiliar systems.{" "}
          <a
            href="https://www.simplypsychology.org/bottom-up-thinking-autism.html"
            rel="noopener"
          >
            What bottom-up thinking is (Simply Psychology)
          </a>
        </Term>
        <Term id="t-demand-avoidance" name="Demand avoidance">
          An anxiety-driven, often automatic, resistance to demands and
          expectations, including ones I'd normally be happy with. It's linked
          with autism and anxiety, and with{" "}
          <SectionLink to="t-intolerance-of-uncertainty">
            intolerance of uncertainty
          </SectionLink>{" "}
          too. People who experience it often describe it as "can't, not won't".
          It's different from a PDA profile, which involves a wider set of
          traits. For me, when I'm overloaded or close to shutdown, a new
          request can feel impossible to take on until I've recovered, even if
          it's small and reasonable. That's why I might say "not right now" and
          come back to it later.{" "}
          <a
            href="https://www.pdasociety.org.uk/what-is-pda/about-demand-avoidance/"
            rel="noopener"
          >
            About demand avoidance (PDA Society)
          </a>{" "}
          ·{" "}
          <a
            href="https://link.springer.com/article/10.1007/s10803-022-05469-3"
            rel="noopener"
          >
            Demand avoidance, autistic traits and anxiety in adults (2022 study)
          </a>
        </Term>
        <Term id="t-direct-communication" name="Direct communication">
          Saying what you mean plainly, and valuing honesty over hints or social
          white lies. It's common among autistic people, and is sometimes
          misread as rudeness even when it's meant kindly. For me, if I say
          something's fine, it's fine, and if it isn't, I'll tell you, kindly.{" "}
          <a
            href="https://www.simplypsychology.org/autism-and-rudeness.html"
            rel="noopener"
          >
            Why directness gets misread as rudeness (Simply Psychology)
          </a>
        </Term>
        <Term id="t-empathy" name="Empathy (feeling vs reading)">
          Empathy has two parts. One is reading what someone feels from their
          cues (cognitive empathy). The other is actually feeling with them and
          caring (emotional or affective empathy). Research suggests autistic
          people more often find the first harder, while the second isn't
          inherently reduced, and for some autistic people it's heightened to
          the point of being overwhelming. For me, I might miss a subtle cue,
          but once I know someone's struggling, I care a great deal. Not to be
          confused with{" "}
          <SectionLink to="t-alexithymia">alexithymia</SectionLink>, which is
          about my own emotions.{" "}
          <a
            href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9839896"
            rel="noopener"
          >
            Emotional empathy in autism (study)
          </a>
        </Term>
        <Term
          id="t-everyday-stress-landing-harder"
          name="Everyday stress landing harder"
        >
          Autistic adults react more strongly to ordinary unpleasant events at
          work and in daily life, even when their stress hormones look the same
          as other people's. Small things add up faster for me, and that leaves{" "}
          <SectionLink to="t-autistic-burnout">less in reserve</SectionLink>{" "}
          when something big comes along.{" "}
          <a
            href="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8266874/"
            rel="noopener"
          >
            Autistic adults' reactions to everyday stress (2021 study)
          </a>
        </Term>
        <Term id="t-executive-dysfunction" name="Executive dysfunction">
          Difficulties with the brain's "management" skills: planning,
          prioritising, starting and switching tasks, holding things in working
          memory, and managing time. It's common in both autism and ADHD, and
          stress or overload make it worse. It's not about intelligence or
          effort. For me, it's a big part of why prioritising a pile of
          competing demands is so hard. It's also why I may miss actions that
          aren't sent to me in writing.{" "}
          <a
            href="https://www.bps.org.uk/psychologist/executive-functioning-autism-and-adhd"
            rel="noopener"
          >
            Executive functioning in autism and ADHD (The Psychologist)
          </a>{" "}
          ·{" "}
          <a
            href="https://embrace-autism.com/executive-challenges-in-autism-and-adhd/"
            rel="noopener"
          >
            Executive challenges in autism &amp; ADHD (Embrace Autism)
          </a>
        </Term>
        <Term
          id="t-interest-based-nervous-system"
          name="Interest-based nervous system"
        >
          A way of describing ADHD attention. Interest, novelty, challenge and
          urgency drive focus more than importance alone does. For me, it can be
          tough to push through to finish something I really care about if it
          has slowed down and other new shiny things have popped up.{" "}
          <a
            href="https://neurodivergentinsights.com/interest-based-nervous-system/"
            rel="noopener"
          >
            Neurodivergent Insights Explainer
          </a>
        </Term>
        <Term id="t-interoception-differences" name="Interoception differences">
          Difficulty noticing internal body signals like hunger, thirst,
          tiredness, pain or stress, or noticing them late. It's common in both
          autism and ADHD. For me, I often don't notice I'm running out of
          energy until I already have, so my breaks are scheduled and my limits
          are set in advance, not judged in the moment.{" "}
          <a
            href="https://neurodivergentinsights.com/autism-adhd-interoception-profiles/"
            rel="noopener"
          >
            What interoception is (Neurodivergent Insights)
          </a>{" "}
          ·{" "}
          <a
            href="https://chadd.org/adhd-news/adhd-news-adults/interoceptive-awareness-and-adhd/"
            rel="noopener"
          >
            Interoceptive awareness and ADHD (CHADD)
          </a>
        </Term>
        <Term
          id="t-intolerance-of-uncertainty"
          name="Intolerance of uncertainty"
        >
          Finding the unexpected or unknown especially stressful. It's
          consistently higher in autistic people, and it's strongly linked to
          anxiety. For me, it's why sudden urgency with no context is so much
          harder than a demanding task I can see coming.{" "}
          <a
            href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7539603"
            rel="noopener"
          >
            Uncertainty and anxiety in autism (2020 review)
          </a>
        </Term>
        <Term id="t-justice-sensitivity" name="Justice sensitivity">
          A heightened awareness of unfairness, and a strong pull to put it
          right, especially when it affects other people. It's widely reported
          by autistic and ADHD people, though research measuring it directly is
          still at an early stage. For me, it's why I speak up when something's
          unfair, and why I find it hard to walk past a problem.{" "}
          <a
            href="https://www.simplypsychology.org/autism-justice-sensitivity.html"
            rel="noopener"
          >
            Justice sensitivity in autism (Simply Psychology)
          </a>{" "}
          ·{" "}
          <a
            href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10973121"
            rel="noopener"
          >
            Autistic adults and speaking up at work (study)
          </a>
        </Term>
        <Term id="t-literal-thinking" name="Literal thinking">
          Taking words at face value, and finding implied meaning, hints or
          vague requests harder or slower to interpret. It doesn't mean not
          understanding figurative language. Research suggests autistic adults
          do understand it, but the literal meaning comes first and the rest
          takes extra effort. For me, if a request is vague, I'll ask a
          clarifying question instead of guessing. Saying exactly what you need
          saves us both time.{" "}
          <a
            href="https://www.open.edu/openlearn/mod/oucontent/view.php?id=67018§ion=1.4"
            rel="noopener"
          >
            Thinking literally and autism (The Open University)
          </a>{" "}
          ·{" "}
          <a
            href="https://ueaeprints.uea.ac.uk/96672/3/OShea_etal_2024_JAutismDevDisord.pdf"
            rel="noopener"
          >
            How autistic adults process metaphors (2024 study)
          </a>
        </Term>
        <Term id="t-masking" name="Masking">
          Hiding or compensating for neurodivergent traits to fit in. It takes a
          lot of energy, and it's a known driver of burnout. It means that how I
          look isn't how I'm coping. For me, I may seem fine in a meeting and
          still be close to shutdown. Please go by what I tell you, not how I
          come across, and accept that{" "}
          <SectionLink to="t-alexithymia">
            I might recognise difficulty later than expected
          </SectionLink>
          .{" "}
          <a
            href="https://www.autism.org.uk/advice-and-guidance/behaviour/masking"
            rel="noopener"
          >
            National Autistic Society Masking explainer
          </a>
        </Term>
        <Term
          id="t-monotropism-and-hyperfocus"
          name="Monotropism and hyperfocus"
        >
          Monotropism is attention that goes deep into a few things at a time
          instead of spreading across many. It's a theory that came from
          autistic researchers, and many autistic people say it fits their
          experience. Hyperfocus is what that can look like in practice:
          intense, absorbed focus on something engaging, to the point of losing
          track of time and everything else. It's common in both autism and
          ADHD. Together they're behind one of my biggest strengths, but they
          also explain why interruptions and context switches cost me so much,
          and why I can miss breaks, meals or messages without noticing. For me,
          that's why I protect focus time, and why my breaks are calendar
          reminders and not left to "when I feel like it".{" "}
          <a
            href="https://www.autism.org.uk/advice-and-guidance/professional-practice/monotropism"
            rel="noopener"
          >
            What monotropism is (National Autistic Society)
          </a>{" "}
          ·{" "}
          <a href="https://doi.org/10.1177/27546330241237883" rel="noopener">
            Hyperfocus and monotropism in autism and ADHD (2024 study)
          </a>
        </Term>
        <Term id="t-pattern-recognition" name="Pattern recognition">
          Noticing structure, rules and regularities, and spotting when
          something breaks them. It's one of the strengths most often linked
          with autism. For me, once I have a model of a system, the things that
          don't fit jump out.{" "}
          <a
            href="https://www.thetransmitter.org/spectrum/finding-strengths-in-autism/"
            rel="noopener"
          >
            Finding strengths in autism (The Transmitter)
          </a>
        </Term>
        <Term id="t-processing-time" name="Processing time">
          Needing longer to take in information, especially spoken information
          or social cues, and to work out a response. It's often linked to
          deeper, more deliberate processing rather than slower thinking. For
          me, I often give my best answer after the meeting, not during it.
          That's why I value notice, an agenda and time to reply in writing.{" "}
          <a
            href="https://neurodivergentinsights.com/glossary/delayed-processing/"
            rel="noopener"
          >
            What delayed processing is (Neurodivergent Insights)
          </a>{" "}
          ·{" "}
          <a
            href="https://drexel.edu/news/archive/2025/july/autistic-adults-overwhelmed-by-nonverbal-social-cues"
            rel="noopener"
          >
            Autistic adults and the effort of nonverbal cues (Drexel, 2025)
          </a>
        </Term>
        <Term id="t-rsd" name="Rejection sensitive dysphoria (RSD)">
          Intense emotional pain triggered by real or perceived rejection or
          criticism, far beyond ordinarily disliking feedback. It isn't a formal
          diagnosis, but it's widely recognised in ADHD and increasingly
          researched. For me, unclear or missing feedback tends to fill up with
          worst-case assumptions, so clear, specific feedback really helps.{" "}
          <a
            href="https://www.understood.org/en/articles/adhd-and-coping-with-rejection"
            rel="noopener"
          >
            Why rejection can hit harder with ADHD (Understood)
          </a>{" "}
          ·{" "}
          <a
            href="https://www.unisq.edu.au/news/2025/07/the-conversation-sensitive-dysphoria"
            rel="noopener"
          >
            What RSD is and how to manage it (The Conversation)
          </a>
        </Term>
        <Term
          id="t-sdam"
          name="Severely deficient autobiographical memory (SDAM)"
        >
          An inability to mentally relive past events from one’s own life; a
          proposed condition, not yet a formal diagnosis. I know what happened
          as facts, with level of detail dropping off significantly for older
          events, but can’t replay it as an experience. For me, it can be
          distressing to know I’m missing out on that ability, but I don’t think
          it impacts my work much.{" "}
          <a
            href="https://aphantasia.com/research/10.1016/j.neuropsychologia.2015.04.012"
            rel="noopener"
          >
            Aphantasia Network SDAM Research
          </a>
        </Term>
        <Term
          id="t-sensory-processing-differences"
          name="Sensory processing differences"
        >
          The brain registering sound, light, touch and so on more (or less)
          intensely. See <SectionLink to="sensory">Sensory</SectionLink>.
        </Term>
        <Term id="t-special-interests" name="Special interests">
          Intense, long-lasting interests that someone knows deeply and finds
          energising. Many autistic people have them, and they often become real
          expertise. Some people prefer to call them "passionate interests".
          Autistic adults often say their interests are good for their
          wellbeing. They aren't distractions, and they're usually a source of
          calm and motivation. They also tie into{" "}
          <SectionLink to="t-monotropism-and-hyperfocus">
            monotropism
          </SectionLink>
          , and with ADHD into the{" "}
          <SectionLink to="t-interest-based-nervous-system">
            interest-based nervous system
          </SectionLink>
          . For me, they're coding, AI and how minds work, which is a big part
          of why I love working in tech, and why I care so much about writing
          pages like this one. Oh, and cosy gaming 🎮{" "}
          <a href="https://pubmed.ncbi.nlm.nih.gov/29427546/" rel="noopener">
            Special interests and wellbeing in autistic adults (2018 study)
          </a>{" "}
          ·{" "}
          <a
            href="https://content.iospress.com/articles/journal-of-vocational-rehabilitation/jvr221218"
            rel="noopener"
          >
            Special interests, work and mental health in autistic adults (2022
            study)
          </a>
        </Term>
        <Term id="t-stimming" name="Stimming">
          Repetitive movements or sounds that help with regulating, focusing or
          calming, like fidgeting, tapping or rocking. Most people stim a
          little, but autistic people tend to stim more, and it matters more for
          their wellbeing. Suppressing it is a form of{" "}
          <SectionLink to="t-masking">masking</SectionLink>. For me, a fidget
          toy helps me stay focused and listen, so it's a sign I'm paying
          attention. I'm also looking at other ways I can gently unmask on this
          front.{" "}
          <a
            href="https://www.autism.org.uk/advice-and-guidance/topics/behaviour/stimming"
            rel="noopener"
          >
            What stimming is (National Autistic Society)
          </a>{" "}
          ·{" "}
          <a
            href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6728747/"
            rel="noopener"
          >
            Autistic adults on why they stim (2019 study)
          </a>
        </Term>
        <Term id="t-time-blindness" name="Time blindness">
          Difficulty sensing how much time has passed, or estimating how long
          something will take. It's common with ADHD. It isn't a formal
          diagnosis, and it isn't carelessness. It often comes with{" "}
          <SectionLink to="t-monotropism-and-hyperfocus">
            hyperfocus
          </SectionLink>
          , when hours pass like minutes. For me, it's one more reason I use
          reminders and scheduled breaks, and why I'd rather give an estimate
          after looking at something properly than off the top of my head. It
          also means I might go blank if you ask “What did you do this week?” or
          “When was that meeting?”.{" "}
          <a
            href="https://www.understood.org/en/articles/adhd-time-blindness"
            rel="noopener"
          >
            ADHD and time blindness (Understood)
          </a>
        </Term>
        <Term id="t-threat-response" name="Threat response">
          The body's automatic reaction to something it reads as a threat:
          fight, flight or freeze. It isn't a choice. Under acute stress, the
          part of the brain that handles planning, reasoning and decisions
          temporarily goes offline, and more automatic circuits take over. For
          me, a sudden urgent ask can trigger this, so I lose access to my best
          thinking until it settles, and if it keeps building{" "}
          <SectionLink to="t-autistic-shutdown">
            it can tip into shutdown
          </SectionLink>
          .{" "}
          <a
            href="https://www.health.harvard.edu/staying-healthy/understanding-the-stress-response"
            rel="noopener"
          >
            How the stress response works (Harvard Health)
          </a>{" "}
          ·{" "}
          <a
            href="https://medicine.yale.edu/lab/arnsten/research/uncontrollable"
            rel="noopener"
          >
            How stress takes the thinking brain offline (Yale)
          </a>
        </Term>
      </dl>
    </>
  );
}
