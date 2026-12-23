// Energy is counted in spoons, after the spoon theory the planner is built
// on. 100 is the most of one kind of energy someone could ever have in a day.

export function spoons(n: number): string {
  return `${n} ${n === 1 ? "spoon" : "spoons"}`;
}

/**
 * One energy type's plan against what was felt, e.g. "25 spoons planned. You
 * felt you had 20 at 9:00, so this is 5 over." Without a check-in time, the
 * day's energy was set some other way, so it says "set for this day".
 */
export function spoonsLine(
  planned: number,
  available: number,
  feltAt: string | null,
): string {
  const had = feltAt
    ? `You felt you had ${available} at ${feltAt}`
    : `You have ${available} set for this day`;
  const rest =
    planned > available
      ? `so this is ${planned - available} over`
      : `so ${available - planned} ${available - planned === 1 ? "is" : "are"} left`;
  return `${spoons(planned)} planned. ${had}, ${rest}.`;
}
