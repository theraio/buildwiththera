import { endOfWeek, format, formatDistanceToNow, parseISO } from "date-fns";
import type { DateRange } from "react-day-picker";
import { DEFAULT_DATE_FORMAT, DEFAULT_DATE_RANGE_FORMAT } from "./constants";

/**
 * Formats a single date with a `date-fns` pattern (see `DATE_FORMATS` for
 * named presets).
 *
 * @param date - The date to format.
 * @param pattern - A `date-fns`-compatible format string.
 * @returns The formatted date, or `undefined` if `date` is `undefined`.
 */
export function formatDate(
  date: Date | undefined,
  pattern: string = DEFAULT_DATE_FORMAT,
) {
  return date ? format(date, pattern) : undefined;
}

/**
 * Formats a `react-day-picker` `DateRange` as a single label, e.g.
 * `"Jun 10, 2026 - Jun 20, 2026"`. While only `from` is set, returns just
 * that date so an in-progress range selection still has a readable label.
 *
 * @param range - The range to format.
 * @param pattern - A `date-fns`-compatible format string applied to both ends.
 * @returns The formatted range, or `undefined` if nothing is selected.
 */
export function formatDateRange(
  range: DateRange | undefined,
  pattern: string = DEFAULT_DATE_RANGE_FORMAT,
) {
  if (!range?.from) return undefined;
  if (!range.to) return formatDate(range.from, pattern);

  return `${formatDate(range.from, pattern)} - ${formatDate(range.to, pattern)}`;
}

/**
 * Formats how long ago (or from now) a date is, e.g. `"3 hours ago"`.
 *
 * @param date - A date, or an ISO string such as a JSON API returns.
 * @returns The relative time with its suffix.
 */
export function formatRelativeTime(date: Date | string): string {
  return formatDistanceToNow(date, { addSuffix: true });
}

/**
 * Reads a calendar day (`YYYY-MM-DD`, as the API stores due dates) as that day in the local time
 * zone, so it never shifts a day the way `new Date("2026-06-10")` (UTC) can.
 *
 * @param value - The day as `YYYY-MM-DD`.
 * @returns Local midnight of that day.
 */
export function parseDateOnly(value: string): Date {
  return parseISO(value);
}

/**
 * Gets the last day of a date's week, which starts on Monday.
 *
 * @param date - Any moment of the week.
 * @returns The week's Sunday, at the end of the day.
 */
export function getEndOfWeek(date: Date): Date {
  return endOfWeek(date, { weekStartsOn: 1 });
}
