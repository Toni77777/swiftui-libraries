export const ACTIVITIES = ["Active", "Quiet", "Unmaintained"] as const;

export type Activity = (typeof ACTIVITIES)[number];

/** The last commit is at most this many years old. Anything older is "Unmaintained". */
const ACTIVE_YEARS = 1;
const QUIET_YEARS = 2;

export const ACTIVITY_HINT: Record<Activity, string> = {
  Active: "Last commit within a year",
  Quiet: "Last commit one to two years ago",
  Unmaintained: "No commits for more than two years",
};

function yearsBefore(date: string, years: number): number {
  const result = new Date(date);
  return result.setUTCFullYear(result.getUTCFullYear() - years);
}

/** `checkedAt` is when the data was collected, so that the same data always gives the same page. */
export function activityOf(lastCommitAt: string | null, checkedAt: string): Activity | null {
  if (lastCommitAt === null) return null;
  const time = Date.parse(lastCommitAt);
  if (time >= yearsBefore(checkedAt, ACTIVE_YEARS)) return "Active";
  return time >= yearsBefore(checkedAt, QUIET_YEARS) ? "Quiet" : "Unmaintained";
}
