import type { Activity } from "./schema";

// When repeating activities fall due. Dates are "YYYY-MM-DD" strings, which
// parse as midnight UTC, so everything here uses UTC methods: local ones give
// the day before in the Americas.

export function checkIsActivityDue(activity: Activity, date: string): boolean {
  if (!activity.repeatConfig?.nextDueDate) return false;
  const start = new Date(activity.repeatConfig.nextDueDate);
  const target = new Date(date);

  const diffTime = target.getTime() - start.getTime();
  if (diffTime < 0) return false;

  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  const { frequency, unit } = activity.repeatConfig;

  if (unit === "days") {
    return diffDays % frequency === 0;
  }
  if (unit === "weeks") {
    return diffDays % (frequency * 7) === 0;
  }
  if (unit === "months") {
    if (target.getUTCDate() !== start.getUTCDate()) return false;
    const months =
      (target.getUTCFullYear() - start.getUTCFullYear()) * 12 +
      (target.getUTCMonth() - start.getUTCMonth());
    return months % frequency === 0;
  }
  if (unit === "years") {
    if (target.getUTCDate() !== start.getUTCDate()) return false;
    if (target.getUTCMonth() !== start.getUTCMonth()) return false;
    const years = target.getUTCFullYear() - start.getUTCFullYear();
    return years % frequency === 0;
  }
  return false;
}

// The latest day before `date` the activity was scheduled for, if any
export function lastDueDateBefore(
  activity: Activity,
  date: string,
): string | undefined {
  const config = activity.repeatConfig;
  let due = config?.nextDueDate;
  if (!due || due >= date) return undefined;
  for (;;) {
    const next = calculateNextDueDate(due, config);
    if (!next || next >= date) return due;
    due = next;
  }
}

export function calculateNextDueDate(
  currentDueDate: string | undefined,
  config: Activity["repeatConfig"],
): string | undefined {
  if (!(config && currentDueDate)) return;
  const date = new Date(currentDueDate);
  const { frequency, unit } = config;

  if (unit === "days") date.setUTCDate(date.getUTCDate() + frequency);
  if (unit === "weeks") date.setUTCDate(date.getUTCDate() + frequency * 7);
  if (unit === "months") date.setUTCMonth(date.getUTCMonth() + frequency);
  if (unit === "years") date.setUTCFullYear(date.getUTCFullYear() + frequency);

  return date.toISOString().split("T")[0];
}
