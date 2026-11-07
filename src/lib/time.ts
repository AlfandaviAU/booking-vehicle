/**
 * All dates are entered and shown in WIB (Asia/Jakarta, UTC+7, no DST)
 * and stored as timestamptz.
 */
export const TZ = "Asia/Jakarta";
const OFFSET = "+07:00";
const OFFSET_MS = 7 * 60 * 60 * 1000;

/** "2026-11-03" + "13.00" | "13:00" -> Date */
export function wibToDate(date: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const m = /^(\d{1,2})[.:](\d{2})$/.exec(time.trim());
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh > 23 || mm > 59) return null;
  const d = new Date(`${date}T${String(hh).padStart(2, "0")}:${m[2]}:00${OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Date -> { date: "YYYY-MM-DD", time: "HH:MM" } in WIB */
export function dateToWib(d: Date) {
  const shifted = new Date(d.getTime() + OFFSET_MS).toISOString();
  return { date: shifted.slice(0, 10), time: shifted.slice(11, 16) };
}

/** Today's date "YYYY-MM-DD" in WIB */
export function todayWib(now = new Date()) {
  return dateToWib(now).date;
}

/** Start of a WIB calendar day as Date */
export function startOfWibDay(date: string) {
  return new Date(`${date}T00:00:00${OFFSET}`);
}

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const fmtDate = new Intl.DateTimeFormat("id-ID", {
  timeZone: TZ,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const fmtShortDate = new Intl.DateTimeFormat("id-ID", {
  timeZone: TZ,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const fmtTime = new Intl.DateTimeFormat("id-ID", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const fmtMonth = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", month: "long", year: "numeric" });

export const formatDate = (d: Date) => fmtDate.format(d);
export const formatShortDate = (d: Date) => fmtShortDate.format(d);
export const formatTime = (d: Date) => fmtTime.format(d).replace(":", ".");

/** Whole-day booking for dates "YYYY-MM-DD" (inclusive): [00.00 first day, 00.00 after last day). */
export function dayRange(startDate: string, endDate: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return null;
  const startAt = startOfWibDay(startDate);
  const endAt = startOfWibDay(addDays(endDate, 1));
  if (Number.isNaN(+startAt) || Number.isNaN(+endAt)) return null;
  return { startAt, endAt };
}

/** True when both ends fall on WIB midnight (a whole-day booking). */
export function isWholeDays(start: Date, end: Date) {
  return dateToWib(start).time === "00:00" && dateToWib(end).time === "00:00" && end > start;
}

/** Last WIB date covered by a booking ("YYYY-MM-DD"). */
export function lastDay(end: Date) {
  return dateToWib(new Date(end.getTime() - 1)).date;
}

/** Number of WIB calendar days a booking covers inside [from, to). */
export function daysWithin(start: Date, end: Date, from: Date, to: Date) {
  const s = Math.max(+start, +from);
  const e = Math.min(+end, +to);
  if (e <= s) return 0;
  const a = dateToWib(new Date(s)).date;
  const b = dateToWib(new Date(e - 1)).date;
  return Math.round((+new Date(`${b}T00:00:00Z`) - +new Date(`${a}T00:00:00Z`)) / 86400_000) + 1;
}

/** "Senin, 9 November 2026" or "Senin, 9 November 2026 – Rabu, 11 November 2026" */
export function formatDateRange(start: Date, end: Date) {
  const last = startOfWibDay(lastDay(end));
  return dateToWib(start).date === lastDay(end) ? formatDate(start) : `${formatDate(start)} – ${formatDate(last)}`;
}

/** Whole-day bookings show dates only; older timed rows keep "…, 13.00 – 15.30 WIB". */
export function formatRange(start: Date, end: Date) {
  if (isWholeDays(start, end)) return formatDateRange(start, end);
  const s = dateToWib(start).date;
  const e = dateToWib(end).date;
  if (s === e) return `${formatDate(start)}, ${formatTime(start)} – ${formatTime(end)} WIB`;
  return `${formatDate(start)} ${formatTime(start)} – ${formatDate(end)} ${formatTime(end)} WIB`;
}

/** "2026-11" -> "November 2026" */
export function formatMonth(month: string) {
  return fmtMonth.format(new Date(`${month}-01T00:00:00Z`));
}

export function isValidMonth(m: string | undefined): m is string {
  return !!m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
}

export function shiftMonth(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}
