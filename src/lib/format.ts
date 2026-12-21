import type { Habit } from './useToday'

// These get a number input and no plural "s". Anything else, like blocks and
// sessions, is logged one at a time.
const TIME_UNITS = ['min', 'hr']

export const isTimeUnit = (unit: string) => TIME_UNITS.includes(unit)

export const plural = (count: number, word: string) => (count === 1 ? word : `${word}s`)

export const unitFor = (habit: Habit, amount: number) =>
  isTimeUnit(habit.unit) ? habit.unit : plural(amount, habit.unit)

/** Formats a plain date like 2026-01-05 without shifting it to another timezone. */
export function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' })
}

/** Like formatDate, but for two dates, like "15–21 December". */
export function formatDateRange(from: string, to: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).formatRange(
    new Date(`${from}T00:00:00Z`),
    new Date(`${to}T00:00:00Z`),
  )
}

/** Drops float noise, like 1.5000000001 hr. */
export const roundAmount = (amount: number) => Number(amount.toFixed(2))
