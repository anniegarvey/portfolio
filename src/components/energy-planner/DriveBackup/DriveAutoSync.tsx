"use client";

import { useEffect, useState } from "react";
import { loadDriveState } from "@/lib/energy-planner/driveBackup";
import { useDriveBackup } from "./useDriveBackup";

const Sync = () => {
  useDriveBackup();
  return null;
};

/**
 * Keeps this device in step with Google Drive while the planner is open,
 * without the Backup button, which lives in settings. Does nothing (and
 * loads nothing from Google) until Drive is connected there.
 */
export const DriveAutoSync = () => {
  const [connected, setConnected] = useState(false);
  useEffect(() => setConnected(loadDriveState().connected), []);
  return connected ? <Sync /> : null;
};
