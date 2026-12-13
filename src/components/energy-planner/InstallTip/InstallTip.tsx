"use client";

import { Smartphone } from "lucide-react";
import { styled } from "next-yak";
import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { getTodayDateString } from "@/lib/date";
import { currentDevice, type Device } from "@/lib/energy-planner/device";
import {
  dismissInstallTip,
  isInstallTipDismissed,
  recordVisit,
  shouldShowInstallTip,
} from "@/lib/energy-planner/installTip";
import { isInstalledApp } from "@/lib/energy-planner/utils";

// Chrome and Edge's own install prompt; not in TypeScript's DOM types yet
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

const STEPS: Record<Device, string> = {
  ios: "Tap the Share button, then Add to Home Screen.",
  android:
    "Open your browser's menu (⋮), then choose Add to Home screen or Install app.",
  desktop: "",
};

/**
 * Suggests adding the planner to the home screen once someone has come back
 * to it on a few days, using the browser's install prompt where it has one.
 */
export function InstallTip() {
  const [device, setDevice] = useState<Device>("desktop");
  const [visitCount, setVisitCount] = useState(0);
  const [dismissed, setDismissed] = useState(true);
  const [installed, setInstalled] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setDevice(currentDevice());
    setVisitCount(recordVisit(getTodayDateString()));
    setDismissed(isInstallTipDismissed());
    setInstalled(isInstalledApp());

    const onPrompt = (e: Event) =>
      setInstallPrompt(e as BeforeInstallPromptEvent);
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (
    !shouldShowInstallTip({
      visitCount,
      installed,
      dismissed,
      device,
      canPrompt: installPrompt !== null,
    })
  ) {
    return null;
  }

  const handleDismiss = () => {
    dismissInstallTip();
    setDismissed(true);
  };

  return (
    <Card aria-label="Add to your home screen" role="note">
      <Title>
        <Smartphone aria-hidden size={14} />
        {device === "desktop"
          ? "Install the planner as an app"
          : "Add the planner to your home screen"}
      </Title>
      <Message>
        It's easier to remember when it sits with your other apps, and it opens
        without internet.
        {installPrompt ? null : ` ${STEPS[device]}`}
      </Message>
      <Actions>
        {installPrompt ? (
          <Button
            onClick={() => {
              installPrompt.prompt();
              // Hidden until the next visit, which offers it again if the
              // browser's prompt was turned down
              setDismissed(true);
            }}
            size="sm"
          >
            {device === "desktop" ? "Install" : "Add to home screen"}
          </Button>
        ) : null}
        <Button
          intent="secondary"
          onClick={handleDismiss}
          size="sm"
          variant="outline"
        >
          No thanks
        </Button>
      </Actions>
    </Card>
  );
}

const Card = styled.section`
  display: flex;
  flex-direction: column;
  gap: 8px;
  background-color: light-dark(var(--color-primary-50), oklch(18% 0.03 270));
  border: 1px solid light-dark(var(--color-primary-200), var(--color-primary-800));
  border-radius: 12px;
  padding: 16px 20px;
`;

const Title = styled.h3`
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 0.95rem;
  font-weight: 650;
  color: light-dark(var(--color-primary-800), var(--color-primary-100));
`;

const Message = styled.p`
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.45;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
`;
