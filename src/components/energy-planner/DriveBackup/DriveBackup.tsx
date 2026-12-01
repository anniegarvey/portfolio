"use client";

import { Cloud } from "lucide-react";
import { styled } from "next-yak";
import { Button } from "@/components/Button";
import { Toggletip } from "@/components/Toggletip";
import { timeAgo } from "./timeAgo";
import { useDriveBackup } from "./useDriveBackup";

export const DriveBackup = () => {
  const drive = useDriveBackup();
  if (drive.status === "loading" || drive.status === "off") return null;

  return (
    <Toggletip
      align="start"
      content={<Panel drive={drive} />}
      icon={<Cloud aria-hidden size={18} />}
      label="Backup"
    />
  );
};

const Panel = ({ drive }: { drive: ReturnType<typeof useDriveBackup> }) => {
  const connected = drive.status === "connected";

  if (drive.found) {
    return (
      <Stack>
        <p>
          Your Drive has a backup from{" "}
          {new Date(drive.found.modifiedTime).toLocaleString()}. Restoring it
          replaces the planner and games on this device.
        </p>
        <Actions>
          <Button disabled={drive.busy} onClick={drive.restore} size="sm">
            Restore it here
          </Button>
          {!connected && (
            <Button
              disabled={drive.busy}
              intent="secondary"
              onClick={drive.backUpNow}
              size="sm"
              variant="outline"
            >
              Replace with this device
            </Button>
          )}
          <Button
            disabled={drive.busy}
            intent="secondary"
            onClick={drive.cancelRestore}
            size="sm"
            variant="ghost"
          >
            Cancel
          </Button>
        </Actions>
        {drive.error && <ErrorText>{drive.error}</ErrorText>}
      </Stack>
    );
  }

  return (
    <Stack>
      {connected ? (
        <p>
          {drive.lastBackupAt
            ? `Backed up to Google Drive ${timeAgo(drive.lastBackupAt)}.`
            : "Connected to Google Drive."}
        </p>
      ) : (
        <p>
          Keep a copy of your planner and games in your own Google Drive. Only
          this app can see it.
        </p>
      )}
      <Actions>
        {connected ? (
          <>
            <Button disabled={drive.busy} onClick={drive.backUpNow} size="sm">
              Back up now
            </Button>
            <Button
              disabled={drive.busy}
              intent="secondary"
              onClick={drive.checkForRestore}
              size="sm"
              variant="outline"
            >
              Restore
            </Button>
            <Button
              disabled={drive.busy}
              intent="secondary"
              onClick={drive.disconnect}
              size="sm"
              variant="ghost"
            >
              Disconnect
            </Button>
          </>
        ) : (
          <Button disabled={drive.busy} onClick={drive.connect} size="sm">
            Connect Google Drive
          </Button>
        )}
      </Actions>
      {drive.error && <ErrorText>{drive.error}</ErrorText>}
    </Stack>
  );
};

const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  p {
    margin: 0;
  }
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
`;

const ErrorText = styled.p`
  color: light-dark(var(--color-rose-700), var(--color-rose-300));
`;
