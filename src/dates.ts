// Shared date helpers. Internal: not exported from the package entry.
// Dates are YYYY-MM-DD strings handled in UTC, so no local time zone can shift a day.
export const DAY = 86_400_000;
export const toTime = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
export const toDate = (time: number) =>
  new Date(time).toISOString().slice(0, 10);
export const addDays = (date: string, days: number) =>
  toDate(toTime(date) + days * DAY);
export function addMonths(date: string, months: number) {
  const [y, m, d] = date.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return toDate(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, last)),
  );
}
export const monthOf = (date: string) => date.slice(0, 7);
/** Column of a date in a week starting on `weekStartsOn` (0 = Sunday). */
export const weekdayIndex = (date: string, weekStartsOn: number) =>
  (new Date(toTime(date)).getUTCDay() - weekStartsOn + 7) % 7;
/** Today in the user's time zone, as YYYY-MM-DD. */
export function localToday() {
  const now = new Date();
  return toDate(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}
