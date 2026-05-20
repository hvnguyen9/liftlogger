/** Format `date` as YYYY-MM-DD in the user's local timezone (using server's view of that TZ). */
export function isoDateInTz(date: Date, timezone: string): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(date);
}

export function todayInTz(timezone: string): string {
  return isoDateInTz(new Date(), timezone);
}
