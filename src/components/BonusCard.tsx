import { habitStyle } from '../lib/habitStyle'
import type { Habit, WeekProgress } from '../lib/useToday'
import { Icon } from './Icon'
import { Meter } from './Meter'

type Props = {
  habits: Habit[]
  progress: WeekProgress[]
  /** What the bonus gives, like "3 hr of Factorio". */
  prize: string
  /** True when a bonus is earned and not used yet. */
  ready: boolean
}

export function BonusCard({ habits, progress, prize, ready }: Props) {
  return (
    <section className="min-w-0 flex-1 basis-80 rounded-3xl border border-line bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium">Weekly bonus</h2>
        {ready && (
          <p className="flex items-center gap-1 rounded-full bg-ink py-1 pr-3 pl-2 text-xs font-medium text-white">
            <Icon name="check" className="size-3.5" />
            Bonus earned
          </p>
        )}
      </div>
      <p className="text-xs text-muted">Reach every goal to get {prize} for free.</p>
      <ul className="mt-4 space-y-3">
        {habits.map((habit) => {
          const goal = progress.find((row) => row.habit_id === habit.id)
          if (!goal) return null
          return (
            <li key={habit.id} className="flex items-center gap-3 text-sm">
              <p className="w-24 shrink-0 truncate">{habit.name}</p>
              <Meter
                value={goal.days_done}
                max={goal.days_target}
                className="h-1.5 flex-1"
                fillClassName={habitStyle(habit.name).bar}
              />
              <p className="shrink-0 text-xs text-muted">
                <span className="text-sm font-medium text-ink">{goal.days_done}</span> /{' '}
                {goal.days_target} days
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
