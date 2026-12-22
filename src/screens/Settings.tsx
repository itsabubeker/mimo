import { type ReactNode, useState } from 'react'
import { Button } from '../components/Button'
import { ExportCard } from '../components/ExportCard'
import { ErrorNote } from '../components/Field'
import { HabitEditor } from '../components/HabitEditor'
import { ItemList } from '../components/ItemList'
import { LoadError } from '../components/LoadError'
import { RewardEditor } from '../components/RewardEditor'
import { RulesCard } from '../components/RulesCard'
import { ThemeCard } from '../components/ThemeCard'
import { plural, roundAmount, unitFor } from '../lib/format'
import { habitCover, rewardCover } from '../lib/covers'
import { supabase } from '../lib/supabase'
import { type HabitRow, type RewardRow, useSettings } from '../lib/useSettings'

function Summary({ text, tags }: { text: string; tags: (string | false)[] }) {
  const shown = tags.filter((tag) => tag !== false)
  return (
    <>
      <p>{text}</p>
      {shown.length > 0 && (
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {shown.map((tag) => (
            <li key={tag} className="rounded-full bg-mist px-2 py-0.5">
              {tag}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function describeHabit(habit: HabitRow): ReactNode {
  const size = roundAmount(habit.unit_size)
  const per = size === 1 ? habit.unit : `${size} ${unitFor(habit, size)}`
  const points = `${habit.points_per_unit} ${plural(habit.points_per_unit, 'pt')} per ${per}`
  const limit = habit.daily_max_points === null ? '' : `, up to ${habit.daily_max_points} a day`
  return (
    <Summary
      text={`Goal ${habit.target} ${unitFor(habit, habit.target)} · ${points}${limit}`}
      tags={[
        habit.in_min_day && 'Minimum day',
        habit.rest_day_exempt && 'Skippable on rest days',
        habit.weekly_target !== null && `Bonus: ${habit.weekly_target} ${plural(habit.weekly_target, 'day')} a week`,
      ]}
    />
  )
}

export function Settings({ email, ready }: { email?: string; ready: boolean }) {
  const { data, error, isPending, refetch } = useSettings(ready)

  const describeReward = (reward: RewardRow) => (
    <Summary
      text={`${reward.cost} ${plural(reward.cost, 'pt')}${reward.unit ? ` per ${reward.unit}` : ''} · ${
        reward.daily_cap === null ? 'No daily limit' : `${reward.daily_cap} a day`
      }`}
      tags={[reward.id === data?.rules.weekly_bonus_reward_id && 'Weekly bonus']}
    />
  )

  return (
    <div className="space-y-5">
      <h1 className="on-pattern text-3xl">Settings</h1>

      {error && (
        <LoadError message={`Couldn't load your settings: ${error.message}`} onRetry={refetch} />
      )}

      {/* Phones stack the cards. Wider screens split them into two columns. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <div className="space-y-5">
          {data ? (
            <>
              <ItemList
                table="habits"
                title="Habits"
                noun="habit"
                items={data.habits}
                styleFor={habitCover}
                describe={describeHabit}
                editor={(habit, close) => (
                  <HabitEditor habit={habit} habits={data.habits} close={close} />
                )}
                restoreNote="Restoring a habit recalculates your past streaks with it."
              />
              <ItemList
                table="rewards"
                title="Rewards"
                noun="reward"
                items={data.rewards}
                styleFor={rewardCover}
                describe={describeReward}
                editor={(reward, close) => (
                  <RewardEditor
                    reward={reward}
                    rewards={data.rewards}
                    isBonus={reward !== null && reward.id === data.rules.weekly_bonus_reward_id}
                    close={close}
                  />
                )}
              />
            </>
          ) : (
            ready && isPending && <p className="text-muted">Loading…</p>
          )}
        </div>

        <div className="space-y-5">
          {data && <RulesCard rules={data.rules} rewards={data.rewards} />}
          {data && <ExportCard />}
          <ThemeCard />
          <AccountCard email={email} />
        </div>
      </div>
    </div>
  )
}

function AccountCard({ email }: { email?: string }) {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function signOut() {
    setError(null)
    setBusy(true)
    // "local" keeps your other devices signed in.
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) setError(error.message)
    setBusy(false)
  }

  return (
    <section aria-label="Account" className="space-y-3 rounded-3xl border border-line bg-card p-5 text-sm">
      <h2 className="text-lg font-medium">Account</h2>
      {email && <p className="wrap-break-word text-muted">Signed in as {email}</p>}
      <Button busy={busy} onClick={signOut}>
        Sign out
      </Button>
      {error && <ErrorNote>Couldn't sign out: {error}</ErrorNote>}
    </section>
  )
}
