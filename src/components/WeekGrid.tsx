import { plural, roundAmount, unitFor } from '../lib/format'
import { habitStyle } from '../lib/habitStyle'
import type { DayStatus, Habit } from '../lib/useToday'
import type { HabitDay } from '../lib/useWeek'
import { DayMark } from './WeekCard'

type Props = {
  habits: Habit[]
  days: { day: string; status: DayStatus }[]
  habitDays: HabitDay[]
  today: string
}

/** One cell: what was logged for a habit on a day, and whether it counts. */
function Cell({ habit, entry, ahead }: { habit: Habit; entry?: HabitDay; ahead: boolean }) {
  if (ahead) return <span className="sr-only">Not yet</span>

  if (!entry) {
    return (
      <div className="h-9 rounded-lg bg-mist">
        <span className="sr-only">Nothing</span>
      </div>
    )
  }

  const amount = roundAmount(entry.amount)
  const text = `${amount} ${unitFor(habit, amount)}, ${entry.met ? 'counts' : "doesn't count"}`
  return (
    <div
      title={text}
      className={`grid h-9 place-items-center rounded-lg text-xs font-medium ${entry.met ? habitStyle(habit.name).tile : 'border border-line text-muted'}`}
    >
      <span aria-hidden>{amount}</span>
      <span className="sr-only">{text}</span>
    </div>
  )
}

export function WeekGrid({ habits, days, habitDays, today }: Props) {
  const points = habitDays.reduce((total, entry) => total + entry.points, 0)
  const entryFor = (habitId: string, day: string) =>
    habitDays.find((entry) => entry.habit_id === habitId && entry.day === day)

  return (
    <section className="rounded-3xl border border-line bg-white p-3 sm:p-5">
      <div className="flex items-center justify-between gap-3 px-1 sm:px-0">
        <h2 className="font-medium">Habits</h2>
        <p className="rounded-full bg-mist px-3 py-1 text-xs font-medium">
          {points} {plural(points, 'pt')} earned
        </p>
      </div>

      {/* Scrolls sideways only if a very narrow phone can't fit the days. */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-separate border-spacing-0.5 text-center text-xs sm:border-spacing-1">
          <caption className="sr-only">Habits by day</caption>
          <thead>
            <tr>
              <td />
              {days.map(({ day, status }) => (
                <th key={day} scope="col" className="space-y-1.5 pb-2 font-normal">
                  <DayMark
                    day={day}
                    status={status}
                    circleClassName="size-8 sm:size-9"
                    labelClassName="sr-only sm:not-sr-only"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {habits.map((habit) => {
              const style = habitStyle(habit.name)
              return (
                <tr key={habit.id}>
                  <th scope="row" className="w-18 pr-1 text-left font-normal sm:w-44">
                    <div className="flex items-center gap-2.5">
                      <div className={`hidden shrink-0 rounded-xl p-1 sm:block ${style.tile}`}>
                        <img src={style.image} alt="" className="size-8" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium wrap-break-word sm:text-sm">{habit.name}</p>
                        <p className="text-muted">{unitFor(habit, 2)}</p>
                      </div>
                    </div>
                  </th>
                  {days.map(({ day }) => (
                    <td key={day}>
                      <Cell habit={habit} entry={entryFor(habit.id, day)} ahead={day > today} />
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 px-1 text-xs text-muted sm:px-0" aria-label="Key">
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-mint" /> Counts for the day
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded border border-line" /> Logged, doesn't count
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-mist" /> Nothing logged
        </li>
      </ul>
    </section>
  )
}
