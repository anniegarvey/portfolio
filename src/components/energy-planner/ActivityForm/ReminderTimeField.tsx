"use client";

import { styled } from "next-yak";
import { useEffect, useState } from "react";
import { Toggletip } from "@/components/Toggletip";
import { currentDevice } from "@/lib/energy-planner/device";
import {
  enablePush,
  getPushSubscription,
} from "@/lib/energy-planner/pushReminders";
import { canNotify } from "@/lib/energy-planner/reminders";
import { isInstalledApp } from "@/lib/energy-planner/utils";

interface ReminderTimeFieldProps {
  id: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}

export function ReminderTimeField({
  id,
  value,
  onChange,
}: ReminderTimeFieldProps) {
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("default");
  // Whether this device gets reminders from the server with the planner closed
  const [pushReady, setPushReady] = useState(false);
  // Safari on iPhone and iPad offers notifications only to Home Screen apps
  const [needsHomeScreen, setNeedsHomeScreen] = useState(false);

  useEffect(() => {
    const current = canNotify() ? Notification.permission : "unsupported";
    setPermission(current);
    setNeedsHomeScreen(currentDevice() === "ios" && !isInstalledApp());
    // Notifications allowed before push existed (or a lapsed subscription):
    // subscribe now rather than waiting for the time to be changed.
    const check =
      current === "granted"
        ? enablePush()
        : getPushSubscription().then((s) => s !== null);
    check.then(setPushReady).catch(() => {});
  }, []);

  const handleChange = async (time: string) => {
    onChange(time || undefined);
    if (!time || permission === "unsupported" || permission === "denied") {
      return;
    }
    // Ask while the user is interacting: browsers ignore unprompted requests.
    const granted =
      permission === "granted" ||
      (await Notification.requestPermission()) === "granted";
    setPermission(Notification.permission);
    if (granted && !pushReady) setPushReady(await enablePush());
  };

  const hintId = `${id}-hint`;

  return (
    <>
      <Label htmlFor={id}>Remind me at</Label>
      <TimeInput
        aria-describedby={hintId}
        id={id}
        onChange={(e) => handleChange(e.target.value)}
        type="time"
        value={value ?? ""}
      />
      <HintRow>
        <Hint id={hintId}>
          {permission === "unsupported"
            ? needsHomeScreen
              ? "On iPhone and iPad, reminders need the planner on your Home Screen. Tap Share, then Add to Home Screen, and open it from there."
              : "This browser can't show notifications."
            : permission === "denied"
              ? "Notifications are blocked. Allow them for this site in your browser settings to get reminders."
              : pushReady
                ? "Sends a notification on days it's planned and not yet done."
                : "Sends a notification on days it's planned and not yet done, while the planner is open."}
        </Hint>
        <Toggletip
          align="start"
          content={<DeviceSteps />}
          label="Reminders on each device"
          size="sm"
        />
      </HintRow>
    </>
  );
}

// Every device's steps, in case the hint above guessed the device wrong
function DeviceSteps() {
  return (
    <StepList>
      <li>
        <strong>iPhone and iPad:</strong> add the planner to your Home Screen
        first (tap Share, then Add to Home Screen; needs iOS 16.4 or later).
        Open it from there, set a time and allow notifications.
      </li>
      <li>
        <strong>Android:</strong> set a time and allow notifications. They
        arrive even with the planner closed.
      </li>
      <li>
        <strong>Computer:</strong> set a time and allow notifications. They
        arrive while your browser is running.
      </li>
    </StepList>
  );
}

const Label = styled.label`
  font-size: 0.875rem;
  font-weight: 500;
`;

const TimeInput = styled.input`
  align-self: flex-start;
  padding: 0.25rem 0.5rem;
  height: 36px;
  border: 1px solid var(--color-grey-500);
  border-radius: 6px;
  background: transparent;
  color: inherit;

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;

const HintRow = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
`;

const StepList = styled.ul`
  margin: 0;
  padding-left: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const Hint = styled.p`
  margin: 0;
  font-size: 0.75rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;
