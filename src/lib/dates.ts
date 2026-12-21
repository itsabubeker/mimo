// Plain dates like 2026-01-05. They're read as UTC so no timezone shifts them.

export function addDays(date: string, days: number) {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

/** The 7 days of the date's week, from Monday. */
export function weekOf(date: string) {
  const daysSinceMonday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => addDays(date, i - daysSinceMonday))
}
