"use client";

import { Cloud } from "lucide-react";
import { styled } from "next-yak";
import { Button } from "@/components/Button";
import { ImportExport } from "@/components/energy-planner/ImportExport";
import { Toggletip } from "@/components/Toggletip";
import { timeAgo } from "./timeAgo";
import { useDriveBackup } from "./useDriveBackup";

/**
 * The planner's Backup button: syncs every app's data through the user's
 * own Google Drive, with a file export and import underneath for anyone
 * not using Drive.
 */
export const DriveBackup = () => {
  const drive = useDriveBackup();

  return (
    <Toggletip
      align="start"
      content={<Panel drive={drive} />}
      icon={<Cloud aria-hidden size={16} />}
      label="Backup"
      size="sm"
    />
  );
};

const Panel = ({ drive }: { drive: ReturnType<typeof useDriveBackup> }) => {
  const showDrive =
    drive.status === "connected" || drive.status === "disconnected";

  return (
    <Stack>
      {showDrive && <DriveSection drive={drive} />}
      <FileSection data-divided={showDrive || undefined}>
        <p>
          {showDrive ? "Or use a backup file:" : "Save or load a backup file:"}
        </p>
        <ImportExport />
      </FileSection>
    </Stack>
  );
};

const DriveSection = ({
  drive,
}: {
  drive: ReturnType<typeof useDriveBackup>;
}) => {
  const connected = drive.status === "connected";
  return (
    <Stack>
      {connected ? (
        <p>
          {drive.lastBackupAt
            ? `Synced with Google Drive ${timeAgo(drive.lastBackupAt)}.`
            : "Connected to Google Drive."}
        </p>
      ) : (
        <p>
          Keep your planner and games in step across your devices, through your
          own Google Drive. Only this app can see the data.
        </p>
      )}
      <Actions>
        {connected ? (
          <>
            <Button disabled={drive.busy} onClick={drive.syncNow} size="sm">
              Sync now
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

const FileSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  &[data-divided] {
    padding-top: 0.75rem;
    margin-top: 0.25rem;
    border-top: 1px solid
      light-dark(var(--color-grey-200), var(--color-grey-700));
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
