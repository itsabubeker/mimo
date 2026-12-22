import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import type { Habit, Reward } from './useToday'

export type HabitRow = Habit & {
  points_per_unit: number
  /** Null means no limit. */
  daily_max_points: number | null
  in_min_day: boolean
  rest_day_exempt: boolean
  /** Days a week needed for the weekly bonus. Null means it isn't part of it. */
  weekly_target: number | null
  sort_order: number
  archived: boolean
}

export type RewardRow = Reward & { sort_order: number; archived: boolean }

export type Rules = {
  user_id: string
  balance_cap: number
  timezone: string
  day_start_hour: number
  rest_days_per_week: number
  /** Null means there's no weekly bonus. */
  weekly_bonus_reward_id: string | null
  weekly_bonus_quantity: number
  /** Weeks after the one it's earned in that it can still be used. */
  weekly_bonus_valid_weeks: number
}

export type Table = 'habits' | 'rewards'

async function fetchSettings() {
  const [habits, rewards, rules] = await Promise.all([
    supabase
      .from('habits')
      .select(
        'id, name, details, unit, target, unit_size, min_amount, blocked_by_habit_id, cover, points_per_unit, daily_max_points, in_min_day, rest_day_exempt, weekly_target, sort_order, archived',
      )
      .order('sort_order')
      .order('created_at')
      .throwOnError(),
    supabase
      .from('rewards')
      .select('id, name, unit, cost, daily_cap, cover, sort_order, archived')
      .order('sort_order')
      .order('created_at')
      .throwOnError(),
    supabase
      .from('settings')
      .select(
        'user_id, balance_cap, timezone, day_start_hour, rest_days_per_week, weekly_bonus_reward_id, weekly_bonus_quantity, weekly_bonus_valid_weeks',
      )
      .single()
      .throwOnError(),
  ])

  return {
    /** Archived ones too. */
    habits: habits.data as HabitRow[],
    rewards: rewards.data as RewardRow[],
    rules: rules.data as Rules,
  }
}

/** Waits for the account to be set up, because the rules row doesn't exist before that. */
export function useSettings(ready: boolean) {
  return useQuery({ queryKey: ['settings'], queryFn: fetchSettings, enabled: ready })
}

// Habits, rewards and rules show up on every screen.
const refresh = (queryClient: QueryClient) =>
  Promise.all(
    ['settings', 'today', 'week'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
  )

export type SaveRow = { id: string | null; values: Record<string, unknown> }

/**
 * Adds a habit or reward when the id is null, or else changes it. Archiving is a change too.
 * Stays pending until every screen's data is fresh.
 */
export function useSaveRow(table: Table) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, values }: SaveRow) => {
      if (id) {
        await supabase.from(table).update(values).eq('id', id).throwOnError()
      } else {
        await supabase.from(table).insert(values).throwOnError()
      }
    },
    onSettled: () => refresh(queryClient),
  })
}

export function useSaveRules(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: Partial<Rules>) => {
      await supabase.from('settings').update(values).eq('user_id', userId).throwOnError()
    },
    onSettled: () => refresh(queryClient),
  })
}

// Matches the API's usual row limit. Pages are read until one comes back empty,
// so a lower limit only means more requests.
const PAGE = 1000

async function fetchAll(table: string) {
  const rows: unknown[] = []
  for (let from = 0; ; from += PAGE) {
    const { data } = await supabase
      .from(table)
      .select('*')
      .order('created_at')
      .order('id')
      .range(from, from + PAGE - 1)
      .throwOnError()
    if (data.length === 0) return rows
    rows.push(...data)
  }
}

/** Downloads every row of yours as one JSON file, archived and deleted ones too. */
export async function exportData() {
  const [settings, habits, rewards, logs, redemptions] = await Promise.all([
    supabase.from('settings').select('*').single().throwOnError(),
    fetchAll('habits'),
    fetchAll('rewards'),
    fetchAll('logs'),
    fetchAll('redemptions'),
  ])
  const data = {
    exported_at: new Date().toISOString(),
    settings: settings.data,
    habits,
    rewards,
    logs,
    redemptions,
  }

  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  // en-CA writes dates as 2026-01-05.
  link.download = `metanoia-${new Date().toLocaleDateString('en-CA')}.json`
  link.click()
  // Some browsers start the download after click returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
