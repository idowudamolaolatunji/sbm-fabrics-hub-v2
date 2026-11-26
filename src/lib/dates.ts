// Lagos is UTC+1 all year, so its date is UTC's date an hour ahead.
const OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Lagos calendar day (YYYY-MM-DD), `daysAgo` days before today. */
export function calendarDay(daysAgo = 0): string {
  return new Date(Date.now() + OFFSET_MS - daysAgo * DAY_MS).toISOString().slice(0, 10);
}

/** The instant a Lagos day starts. */
export function calendarDayStart(day: string): Date {
  return new Date(`${day}T00:00:00+01:00`);
}
