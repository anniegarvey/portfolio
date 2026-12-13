"use client";

import Link from "next/link";
import { styled } from "next-yak";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { getEnergyTypeDescription } from "@/lib/energy-planner/capacityReadings";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import { EnergyTypeIcon } from "../EnergyTypeIcon";

const SPOON_DRAWER_URL =
  "https://neurodivergentinsights.com/the-neurodivergent-spoon-drawer-spoon-theory-for-adhders-and-autists/";

interface Screen {
  title: string;
  body: ReactNode;
  /** A link to change what this screen describes */
  change?: { href: string; label: string };
}

/**
 * The welcome screens a newcomer sees once, before the day's first energy
 * check. Closing it at any point counts as seen.
 */
export function PlannerIntro({
  isOpen,
  onFinish,
}: {
  isOpen: boolean;
  onFinish: () => void;
}) {
  const [step, setStep] = useState(0);
  const screens = useScreens();
  const screen = screens[step];
  const last = step === screens.length - 1;

  const finish = () => {
    setStep(0);
    onFinish();
  };

  return (
    <Modal
      description={`Welcome, ${step + 1} of ${screens.length}`}
      isOpen={isOpen}
      onClose={finish}
      title={screen.title}
    >
      <Body>{screen.body}</Body>
      <Dots aria-hidden>
        {screens.map((s, i) => (
          <Dot data-current={i === step} key={s.title} />
        ))}
      </Dots>
      <Actions>
        {step > 0 && (
          <Button
            intent="secondary"
            onClick={() => setStep(step - 1)}
            variant="outline"
          >
            Back
          </Button>
        )}
        <Button onClick={last ? finish : () => setStep(step + 1)}>
          {last ? "Let's check in" : "Next"}
        </Button>
      </Actions>
      <Footer>
        {screen.change && (
          <Link href={screen.change.href} onClick={onFinish}>
            {screen.change.label}
          </Link>
        )}
        {!last && (
          <SkipButton onClick={finish} type="button">
            Skip intro
          </SkipButton>
        )}
      </Footer>
    </Modal>
  );
}

function useScreens(): Screen[] {
  const { energyTypes, zones } = useEnergyPlanner();
  return [
    {
      title: "Your energy is limited",
      body: (
        <>
          <p>
            Some days you start with more energy than others, and everything you
            do uses some. Energy Planner helps you see how much you have and
            spend it on what matters to you.
          </p>
          <p>
            It&apos;s built on spoon theory, as extended for neurodivergent
            people by Dr Megan Anna Neff: you don&apos;t have one store of
            energy but several, and{" "}
            <a
              href={SPOON_DRAWER_URL}
              rel="noopener noreferrer"
              target="_blank"
            >
              each can run low on its own
            </a>
            .
          </p>
        </>
      ),
    },
    {
      title: "Your kinds of energy",
      body: (
        <>
          <p>
            You start with three. They&apos;re what I, the person who made this,
            tend to run low on. Yours may be different.
          </p>
          <Chips>
            {energyTypes.map((type) => (
              <Chip key={type.id}>
                <ChipName style={{ color: type.color }}>
                  <EnergyTypeIcon size={16} type={type} />
                  {type.label}
                </ChipName>
                {getEnergyTypeDescription(type)}
              </Chip>
            ))}
          </Chips>
          <Aside>
            Others run low on Sensory energy (noise, light, crowds). You can
            rename these, add your own, or remove any.
          </Aside>
        </>
      ),
      change: {
        href: "/energy-planner/settings",
        label: "Change my energy types",
      },
    },
    {
      title: "Your times of day",
      body: (
        <>
          <p>
            Energy rises and falls through the day, so the kinds of energy you
            have in the morning may not be what you have in the evening. Your
            day is split into zones, and each zone can have a description as a
            hint for when things are easiest.
          </p>
          <Chips>
            {zones.map((zone) => (
              <Chip key={zone.id}>
                <ChipName>{zone.name}</ChipName>
                {zone.description}
              </Chip>
            ))}
          </Chips>
          <Aside>
            For example: &quot;Clearest head. Good for planning and
            paperwork.&quot; Rename, add or describe zones to fit your days.
          </Aside>
        </>
      ),
      change: { href: "/energy-planner/settings", label: "Change my zones" },
    },
    {
      title: "How a day works",
      body: (
        <Steps>
          <li>
            <b>Check in.</b> Rate each kind of energy. Low is fine. Later, a
            quick recheck shows how the day is really going.
          </li>
          <li>
            <b>Plan.</b> Add activities to your zones. Each has a rough cost for
            each kind of energy.
          </li>
          <li>
            <b>Adjust.</b> Over your energy? Move something to tomorrow or swap
            in something restorative.
          </li>
          <li>
            <b>Tick off.</b> Anything left undone waits for you, no rush.
          </li>
        </Steps>
      ),
    },
    {
      title: "Points, games, and your data",
      body: (
        <>
          <p>
            Finishing activities and checking in earn points to spend in small
            games. There are no streaks to keep up.
          </p>
          <p>
            Your data stays with you. There&apos;s no account, and everything
            stays in this browser unless you turn on Google Drive backup or
            reminders. <Link href="/privacy">Privacy</Link> ·{" "}
            <Link href="/energy-planner/about">About</Link>
          </p>
        </>
      ),
    },
  ];
}

const Body = styled.div`
  font-size: 0.95rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));

  p {
    margin: 0 0 12px;
  }

  a {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
    text-decoration: underline;
  }
`;

const Chips = styled.div`
  display: grid;
  gap: 8px;
  margin-bottom: 12px;
`;

const Chip = styled.div`
  padding: 8px 12px;
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  border-radius: 10px;
  font-size: 0.85rem;
`;

const ChipName = styled.span`
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
`;

const Aside = styled.p`
  padding: 8px 12px;
  border: 1px dashed light-dark(var(--color-primary-200), var(--color-primary-700));
  border-radius: 10px;
  font-size: 0.85rem;
`;

const Steps = styled.ol`
  display: grid;
  gap: 10px;
  margin: 0 0 12px;
  padding-left: 20px;
`;

const Dots = styled.div`
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-block: 8px 16px;
`;

const Dot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 4px;
  background: light-dark(var(--color-primary-200), var(--color-primary-800));

  &[data-current="true"] {
    width: 20px;
    background: var(--color-primary-600);
  }
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
`;

const Footer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  font-size: 0.85rem;

  a {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
  }
`;

const SkipButton = styled.button`
  margin-left: auto;
  min-height: 44px;
  padding: 0 4px;
  border: 0;
  background: none;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
`;
