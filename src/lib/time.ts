// Nepal is UTC+05:45 all year. "Today" must mean the shop's day, not the server's.
const OFFSET_MS = (5 * 60 + 45) * 60_000;
const DAY_MS = 86_400_000;
const TZ = "Asia/Kathmandu";

/** The moment the Nepali day containing `at` began. */
export function startOfDay(at = new Date()): Date {
  return new Date(Math.floor((at.getTime() + OFFSET_MS) / DAY_MS) * DAY_MS - OFFSET_MS);
}

export const addDays = (at: Date, days: number) => new Date(at.getTime() + days * DAY_MS);

/** Calendar days between two moments, counted in Nepali days. */
export const daysBetween = (from: Date, to: Date) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);

export const isoDay = (at: Date) => new Date(at.getTime() + OFFSET_MS).toISOString().slice(0, 10);

export const formatDate = (at: Date) =>
  at.toLocaleDateString("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });

export const formatDateTime = (at: Date) =>
  at.toLocaleString("en-GB", { timeZone: TZ, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
