function parse(dateStr: string): Date {
  return new Date(`${dateStr}T12:00:00`);
}

/** "Monday 5 January" */
export function formatEntryDate(dateStr: string): string {
  return parse(dateStr).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

/** "5 Jan" */
export function formatShortDate(dateStr: string): string {
  return parse(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

/** "January 2026" */
export function formatMonth(dateStr: string): string {
  return parse(dateStr).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
}
