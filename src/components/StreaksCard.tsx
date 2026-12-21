import { plural } from '../lib/format'
import { habitStyle } from '../lib/habitStyle'
import type { Habit, Streak } from '../lib/useToday'
import { Icon } from './Icon'

type Props = { habits: Habit[]; streaks: Streak[] }

/** Streaks as they are now, whichever week is shown. */
export function StreaksCard({ habits, streaks }: Props) {
  const overall = streaks.find((row) => row.habit_id === null)?.streak ?? 0

  return (
    <section className="rounded-3xl border border-line bg-white p-5">
      <h2 className="font-medium">Streaks</h2>
      <p className="text-xs text-muted">Where you are today.</p>

      <div className="confetti mt-4 flex items-center gap-3 rounded-2xl bg-peach p-4">
        <Icon name="flame" className="size-9 shrink-0" />
        <p className="text-sm">
          <span className="block text-3xl font-medium">{overall}</span>
          {plural(overall, 'day')} in a row
        </p>
      </div>

      <ul className="mt-4 space-y-3">
        {habits.map((habit) => {
          const streak = streaks.find((row) => row.habit_id === habit.id)
          if (!streak) return null
          const style = habitStyle(habit.name)
          return (
            <li key={habit.id} className="flex items-center gap-3 text-sm">
              <div className={`shrink-0 rounded-xl p-1 ${style.tile}`}>
                <img src={style.image} alt="" className="size-7" />
              </div>
              <p className="min-w-0 flex-1 wrap-break-word">{habit.name}</p>
              <p className="flex shrink-0 items-center gap-1 text-xs text-muted">
                <span className="text-sm font-medium text-ink">{streak.streak}</span>
                {plural(streak.streak, streak.period)}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
