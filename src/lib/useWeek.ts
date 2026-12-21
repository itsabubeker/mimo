import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'
import { type DayStatus, type WeekProgress, weekStatuses } from './useToday'

/** A habit's total for one day. Met means the day counts for that habit. */
export type HabitDay = { day: string; habit_id: string; amount: number; points: number; met: boolean }

async function fetchWeek(weekStart: string) {
  const week = { p_week_start: weekStart }
  const [days, statuses, progress] = await Promise.all([
    supabase.rpc('get_week', week).throwOnError(),
    supabase.rpc('get_week_days', week).throwOnError(),
    supabase.rpc('get_week_progress', week).throwOnError(),
  ])

  return {
    /** Only days with logs. */
    habitDays: days.data as HabitDay[],
    days: weekStatuses(weekStart, statuses.data as { day: string; status: DayStatus }[]),
    progress: progress.data as WeekProgress[],
  }
}

/**
 * The week that starts on the given Monday, or nothing while it's empty.
 * Keeps showing the last week while a new one loads.
 */
export function useWeek(weekStart: string) {
  return useQuery({
    queryKey: ['week', weekStart],
    queryFn: () => fetchWeek(weekStart),
    enabled: weekStart !== '',
    placeholderData: keepPreviousData,
  })
}
