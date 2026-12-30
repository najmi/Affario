/**
 * Offers start and end on calendar days chosen by Libyan merchants, so
 * "today" is the date in Tripoli (UTC+2, no daylight saving), not in UTC.
 * Using the UTC date kept an offer that ended yesterday visible until 02:00,
 * and showed an offer starting today only from 02:00.
 */
export const BUSINESS_TIME_ZONE = 'Africa/Tripoli';

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The Tripoli calendar date of `now`, as YYYY-MM-DD. */
export function tripoliDateString(now: Date = new Date()): string {
  return formatter.format(now);
}

/** The Tripoli calendar date of `now`, as midnight UTC (how date columns are stored). */
export function tripoliToday(now: Date = new Date()): Date {
  return new Date(`${tripoliDateString(now)}T00:00:00.000Z`);
}
