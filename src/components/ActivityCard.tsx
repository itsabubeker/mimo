import type { CSSProperties } from 'react'
import target from '../assets/habits/default.svg'
import { plural, unitFor } from '../lib/format'
import { habitCover } from '../lib/covers'
import type { Habit, Log } from '../lib/useToday'

/** How many columns are left in the last row, or the whole row when it's full. */
const spaceLeft = (count: number, columns: number) => columns - (count % columns)

/** Goes last in the habit grid and fills whatever space the habit cards leave. */
export function ActivityCard({ habits, logs }: { habits: Habit[]; logs: Log[] }) {
  const spans = {
    '--span-2': spaceLeft(habits.length, 2),
    '--span-3': spaceLeft(habits.length, 3),
    '--span-4': spaceLeft(habits.length, 4),
    '--span-5': spaceLeft(habits.length, 5),
  } as CSSProperties

  return (
    <section
      style={spans}
      className="flex min-w-0 flex-col rounded-3xl border border-line bg-card p-4 @lg:col-span-(--span-2) @3xl:col-span-(--span-3) @5xl:col-span-(--span-4) @7xl:col-span-(--span-5)"
    >
      <h2 className="font-medium">Activity</h2>
      {logs.length === 0 ? (
        <div className="my-auto py-4 text-center text-sm text-muted">
          <img src={target} alt="" className="mx-auto mb-2 h-20" />
          Nothing logged yet. Your logs will show up here.
        </div>
      ) : (
        <ul className="mt-3 grid max-h-60 grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-2 overflow-y-auto">
          {logs.map((log) => {
            const habit = habits.find((other) => other.id === log.habit_id)
            if (!habit) return null
            const style = habitCover(habit.cover)
            return (
              <li
                key={log.id}
                className="flex items-center gap-3 rounded-2xl bg-mist p-2 pr-4 motion-safe:animate-enter"
              >
                <div className={`shrink-0 rounded-xl p-1 ${style.tile}`}>
                  <img src={style.image} alt="" className="h-9 w-12" />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-medium">{habit.name}</p>
                  <p className="text-xs text-muted">
                    {log.amount} {unitFor(habit, log.amount)}, logged{' '}
                    {new Date(log.created_at).toLocaleString(undefined, {
                      weekday: 'short',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-medium">
                  +{log.points} {plural(log.points, 'pt')}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
