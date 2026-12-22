import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addDays, weekOf } from './dates'
import { supabase } from './supabase'

export type Habit = {
  id: string
  name: string
  details: string | null
  unit: string
  target: number
  unit_size: number
  min_amount: number
  blocked_by_habit_id: string | null
  /** Picked in Settings. Null shows the default picture. */
  cover: string | null
}

export type Log = {
  id: string
  habit_id: string
  date: string
  amount: number
  earned: number
  points: number
  created_at: string
}

export type Reward = {
  id: string
  name: string
  unit: string | null
  cost: number
  /** How many can be redeemed per day. Null means no limit. */
  daily_cap: number | null
  /** Picked in Settings. Null shows the default picture. */
  cover: string | null
}

export type Redemption = {
  id: string
  reward_id: string
  quantity: number
  /** The total for the whole quantity. */
  cost: number
  /** Set when a weekly bonus paid for it. */
  bonus_week: string | null
  created_at: string
  /** Comes with the redemption, so it's there even if the reward is archived. */
  reward: { name: string; unit: string | null; cover: string | null }
}

export type WeekProgress = { habit_id: string; days_done: number; days_target: number }
/** The overall streak has no habit. */
export type Streak = { habit_id: string | null; period: 'day' | 'week'; streak: number }
/** Empty means the day is still ahead, or before the first log. */
export type DayStatus = 'done' | 'rest' | 'miss' | 'pending' | 'empty'

/** Each day of the date's week with its status from get_week_days. */
export function weekStatuses(date: string, rows: { day: string; status: DayStatus }[]) {
  return weekOf(date).map((day) => ({
    day,
    status: rows.find((row) => row.day === day)?.status ?? ('empty' as const),
  }))
}

async function fetchToday() {
  // The server decides what day it is, because a day ends at 4 am.
  const { data: today } = await supabase.rpc('get_today').throwOnError()
  const yesterday = addDays(today, -1)

  const [
    habits,
    logs,
    balance,
    settings,
    rewards,
    redemptions,
    weekDays,
    weekProgress,
    streaks,
    bonusWeek,
  ] = await Promise.all([
    supabase
      .from('habits')
      .select(
        'id, name, details, unit, target, unit_size, min_amount, blocked_by_habit_id, cover',
      )
      .eq('archived', false)
      .order('sort_order')
      .order('created_at')
      .throwOnError(),
    supabase
      .from('logs')
      .select('id, habit_id, date, amount, earned, points, created_at')
      .eq('deleted', false)
      .in('date', [today, yesterday])
      .order('created_at', { ascending: false })
      .throwOnError(),
    supabase.rpc('get_balance').throwOnError(),
    supabase
      .from('settings')
      .select('balance_cap, weekly_bonus_reward_id, weekly_bonus_quantity')
      .single()
      .throwOnError(),
    supabase
      .from('rewards')
      .select('id, name, unit, cost, daily_cap, cover')
      .eq('archived', false)
      .order('sort_order')
      .order('created_at')
      .throwOnError(),
    supabase
      .from('redemptions')
      .select('id, reward_id, quantity, cost, bonus_week, created_at, reward:rewards(name, unit, cover)')
      .eq('deleted', false)
      .eq('date', today)
      .order('created_at', { ascending: false })
      .throwOnError(),
    supabase.rpc('get_week_days').throwOnError(),
    supabase.rpc('get_week_progress').throwOnError(),
    supabase.rpc('get_streaks').throwOnError(),
    supabase.rpc('get_claimable_bonus_week').throwOnError(),
  ])

  const bonusReward = (rewards.data as Reward[]).find(
    (reward) => reward.id === settings.data.weekly_bonus_reward_id,
  )
  const quantity = settings.data.weekly_bonus_quantity as number

  return {
    today: today as string,
    yesterday,
    habits: habits.data as Habit[],
    logs: logs.data as Log[],
    balance: balance.data as number,
    balanceCap: settings.data.balance_cap as number,
    rewards: rewards.data as Reward[],
    /** Today's only, latest first. */
    redemptions: redemptions.data as unknown as Redemption[],
    week: weekStatuses(today, weekDays.data as { day: string; status: DayStatus }[]),
    weekProgress: weekProgress.data as WeekProgress[],
    streaks: streaks.data as Streak[],
    bonusReady: bonusWeek.data !== null,
    bonusCover: bonusReward?.cover ?? null,
    bonusPrize:
      bonusReward &&
      `${quantity} ${bonusReward.unit ? `${bonusReward.unit} of` : '×'} ${bonusReward.name}`,
  }
}

export function useToday() {
  return useQuery({ queryKey: ['today'], queryFn: fetchToday })
}

export type LogAction = { type: 'log'; amount: number } | { type: 'undo' }

/** Logs a habit or undoes its latest log. Stays pending until the screen's data is fresh. */
export function useLogAction(habitId: string, date: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (action: LogAction) => {
      const target = { p_habit_id: habitId, p_date: date }
      if (action.type === 'undo') {
        await supabase.rpc('undo_log', target).throwOnError()
      } else {
        await supabase
          .rpc('log_habit', { ...target, p_amount: action.amount })
          .throwOnError()
      }
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['today'] }),
        queryClient.invalidateQueries({ queryKey: ['week'] }),
      ]),
  })
}

export type RewardAction =
  | { type: 'redeem'; rewardId: string }
  | { type: 'bonus' }
  | { type: 'undo'; redemptionId: string }

/** Redeems a reward or the weekly bonus, or undoes one. Stays pending until the screen's data is fresh. */
export function useRewardAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (action: RewardAction) => {
      if (action.type === 'redeem') {
        await supabase.rpc('redeem_reward', { p_reward_id: action.rewardId }).throwOnError()
      } else if (action.type === 'bonus') {
        await supabase.rpc('redeem_weekly_bonus').throwOnError()
      } else {
        await supabase
          .rpc('undo_redemption', { p_redemption_id: action.redemptionId })
          .throwOnError()
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['today'] }),
  })
}
