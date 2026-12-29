import type { Activity, RepeatConfig } from "./schema";

// When repeating activities fall due. Dates are "YYYY-MM-DD" strings, which
// parse as midnight UTC, so everything here uses UTC methods: local ones give
// the day before in the Americas.

function lastDayOfMonth(date: Date): number {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
}

function monthsBetweenRepeats({ frequency, unit }: RepeatConfig): number {
  return unit === "years" ? frequency * 12 : frequency;
}

// The day of the month a monthly or yearly repeat aims for. A remembered
// dayOfMonth only counts while the due date sits on its month's last day, so
// moving the due date elsewhere starts afresh from there.
function aimedDay(due: Date, { dayOfMonth = 0 }: RepeatConfig): number {
  const day = due.getUTCDate();
  return day === lastDayOfMonth(due) ? Math.max(day, dayOfMonth) : day;
}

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
  const months =
    (target.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (target.getUTCMonth() - start.getUTCMonth());
  return (
    months % monthsBetweenRepeats(activity.repeatConfig) === 0 &&
    target.getUTCDate() ===
      Math.min(aimedDay(start, activity.repeatConfig), lastDayOfMonth(target))
  );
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

// The next due date after `dueDate`, one of the schedule's due days
export function calculateNextDueDate(
  dueDate: string | undefined,
  config: Activity["repeatConfig"],
): string | undefined {
  if (!(config && dueDate)) return;
  const date = new Date(dueDate);
  const { frequency, unit } = config;

  if (unit === "days" || unit === "weeks") {
    const days = unit === "days" ? frequency : frequency * 7;
    date.setUTCDate(date.getUTCDate() + days);
  } else {
    const day = aimedDay(new Date(config.nextDueDate ?? dueDate), config);
    // From the 1st, so a long month can't spill over a short one
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + monthsBetweenRepeats(config));
    date.setUTCDate(Math.min(day, lastDayOfMonth(date)));
  }

  return date.toISOString().split("T")[0];
}

// Moves the schedule on to the due day after `dueDate`
export function advanceSchedule(
  config: RepeatConfig,
  dueDate: string | undefined,
): RepeatConfig {
  const nextDueDate = calculateNextDueDate(dueDate, config);
  const { dayOfMonth: _, ...rest } = config;
  if (!nextDueDate || config.unit === "days" || config.unit === "weeks") {
    return { ...rest, nextDueDate };
  }
  const day = aimedDay(new Date(config.nextDueDate ?? nextDueDate), config);
  return day > new Date(nextDueDate).getUTCDate()
    ? { ...rest, nextDueDate, dayOfMonth: day }
    : { ...rest, nextDueDate };
}

// Restarts the schedule from a date someone picked. A new date brings its own
// day of the month, so it drops the remembered one.
export function restartSchedule(
  config: RepeatConfig,
  nextDueDate: string | undefined,
): RepeatConfig {
  if (nextDueDate === config.nextDueDate) return config;
  const { dayOfMonth: _, ...rest } = config;
  return { ...rest, nextDueDate };
}
