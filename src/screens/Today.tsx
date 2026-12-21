import { useState } from 'react'
import fox from '../assets/fox.svg'
import { ActivityCard } from '../components/ActivityCard'
import { BonusCard } from '../components/BonusCard'
import { HabitCard } from '../components/HabitCard'
import { LoadError } from '../components/LoadError'
import { Meter } from '../components/Meter'
import { Pop } from '../components/Pop'
import { RewardsCard } from '../components/RewardsCard'
import { WeekCard } from '../components/WeekCard'
import { formatDate, plural } from '../lib/format'
import { type Habit, useToday } from '../lib/useToday'

const DAYS = ['today', 'yesterday'] as const

export function Today({ name }: { name?: string }) {
  const [day, setDay] = useState<(typeof DAYS)[number]>('today')
  const { data, error, isPending, refetch } = useToday()

  if (isPending) return <p className="text-muted">Loading…</p>

  const loadError = error && (
    <LoadError message={`Couldn't load your habits: ${error.message}`} onRetry={refetch} />
  )
  if (!data) return loadError

  const date = data[day]
  const logs = data.logs.filter((log) => log.date === date)
  const logsFor = (habitId: string) => logs.filter((log) => log.habit_id === habitId)

  const amountFor = (habitId: string) =>
    logsFor(habitId).reduce((total, log) => total + log.amount, 0)

  function blockedBy(habit: Habit) {
    const blocker = data?.habits.find((other) => other.id === habit.blocked_by_habit_id)
    if (!blocker) return undefined
    return amountFor(blocker.id) >= blocker.min_amount ? blocker.name : undefined
  }

  const streakFor = (habitId: string | null) =>
    data.streaks.find((row) => row.habit_id === habitId)

  const done = data.habits.filter((habit) => amountFor(habit.id) >= habit.target).length
  const points = logs.reduce((total, log) => total + log.points, 0)
  const lost = logs.reduce((total, log) => total + log.earned - log.points, 0)

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-lg font-medium">{name ? `Hello, ${name}` : 'Hello'}</p>
          <p className="text-sm text-violet">
            {formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-4 text-3xl capitalize">{day}</h1>
        </div>
        <div
          role="group"
          aria-label="Day"
          className="relative grid grid-cols-2 rounded-full border border-line bg-white p-1"
        >
          {/* Slides to the picked day. */}
          <span
            aria-hidden
            className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-ink duration-250 ease-out motion-safe:transition-transform ${day === 'yesterday' ? 'translate-x-full' : ''}`}
          />
          {DAYS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setDay(option)}
              aria-pressed={day === option}
              className={`btn h-9 capitalize ${day === option ? 'text-white' : 'text-muted hover:text-ink'}`}
            >
              {option}
            </button>
          ))}
        </div>
      </header>

      {loadError}

      {/* Phones stack every card by its order. Wider screens split them into two columns. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="contents lg:block lg:space-y-5">
          <div className="order-3 flex flex-wrap gap-5">
            <WeekCard week={data.week} streak={streakFor(null)?.streak ?? 0} />
            {data.bonusPrize && data.weekProgress.length > 0 && (
              <BonusCard
                habits={data.habits}
                progress={data.weekProgress}
                prize={data.bonusPrize}
                ready={data.bonusReady}
              />
            )}
          </div>

          <section className="@container order-2">
            <h2 className="mb-3 text-lg font-medium">Habits</h2>
            {/* The columns must match the spans in ActivityCard. */}
            <div className="grid gap-4 @lg:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4 @7xl:grid-cols-5">
              <ul className="contents">
                {data.habits.map((habit) => (
                  // The date in the key clears inputs and errors when the day changes.
                  <HabitCard
                    key={`${date} ${habit.id}`}
                    habit={habit}
                    date={date}
                    logs={logsFor(habit.id)}
                    streak={streakFor(habit.id)}
                    blockedBy={blockedBy(habit)}
                  />
                ))}
              </ul>
              <ActivityCard habits={data.habits} logs={logs} />
            </div>
          </section>
        </div>

        <div className="contents lg:block lg:space-y-5">
          <section
            aria-label="Points"
            className="confetti order-1 rounded-3xl border border-line bg-linear-to-b from-lime to-white p-5"
          >
            <div className="flex items-center justify-between gap-4 lg:flex-col lg:items-stretch">
              <div>
                <h2 className="text-lg font-medium">Balance</h2>
                <p className="text-muted">
                  <span className="text-5xl font-medium text-ink">
                    <Pop value={data.balance} />
                  </span> /{' '}
                  {data.balanceCap} points
                </p>
              </div>
              <img src={fox} alt="" className="w-32 shrink-0 lg:w-full" />
            </div>
            <Meter
              value={data.balance}
              max={data.balanceCap}
              className="mt-4 h-2.5"
              fillClassName="bg-violet"
            />
            {lost > 0 && (
              <p role="status" className="mt-3 rounded-xl bg-peach px-3 py-2 text-xs motion-safe:animate-enter">
                {lost} {plural(lost, 'point')} lost because your balance was full.
              </p>
            )}
            <dl className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-mist px-4 py-3">
                <dt className="text-xs text-muted">Earned</dt>
                <dd className="text-xl font-medium">
                  <Pop value={points} />
                </dd>
              </div>
              <div className="rounded-2xl bg-mist px-4 py-3">
                <dt className="text-xs text-muted">Habits done</dt>
                <dd className="text-xl font-medium">
                  <Pop value={done} /> / {data.habits.length}
                </dd>
              </div>
            </dl>
          </section>

          <RewardsCard rewards={data.rewards} balance={data.balance} />
        </div>
      </div>
    </div>
  )
}
