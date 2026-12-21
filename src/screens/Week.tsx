import { useState } from 'react'
import { BonusCard } from '../components/BonusCard'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { LoadError } from '../components/LoadError'
import { StreaksCard } from '../components/StreaksCard'
import { WeekGrid } from '../components/WeekGrid'
import { addDays, weekOf } from '../lib/dates'
import { formatDateRange } from '../lib/format'
import { useToday } from '../lib/useToday'
import { useWeek } from '../lib/useWeek'

const ARROW = 'btn h-9 w-10 px-0 enabled:hover:bg-mist'

function titleFor(weeksAgo: number) {
  if (weeksAgo === 0) return 'This week'
  if (weeksAgo === 1) return 'Last week'
  return `${weeksAgo} weeks ago`
}

export function Week() {
  const [weeksAgo, setWeeksAgo] = useState(0)
  const today = useToday()
  // Waits for the server's today, because a day ends at 4 am.
  const thisWeek = today.data ? weekOf(today.data.today)[0] : ''
  const start = thisWeek && addDays(thisWeek, -7 * weeksAgo)
  const week = useWeek(start)

  if (today.isPending) return <p className="text-muted">Loading…</p>

  const loadError = today.error && (
    <LoadError message={`Couldn't load your habits: ${today.error.message}`} onRetry={today.refetch} />
  )
  if (!today.data) return loadError
  const data = today.data

  // Days before the first log have no status, so there's nothing further back.
  const isFirstWeek =
    !week.isPlaceholderData && week.data?.days.every((day) => day.status === 'empty')
  const progress = week.data?.progress ?? []
  const bonusEarned =
    progress.length > 0 && progress.every((goal) => goal.days_done >= goal.days_target)

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="on-pattern text-3xl">{titleFor(weeksAgo)}</h1>
        <div className="flex items-center gap-2">
          {weeksAgo > 1 && (
            <Button look="secondary" onClick={() => setWeeksAgo(0)} className="motion-safe:animate-badge">
              This week
            </Button>
          )}
          {/* A pager, not a switch: the dates sit between the arrows and nothing looks picked. */}
          <nav aria-label="Weeks" className="flex items-center rounded-full border border-line bg-white p-1">
            <button
              type="button"
              disabled={isFirstWeek}
              onClick={() => setWeeksAgo(weeksAgo + 1)}
              aria-label="Previous week"
              title="Previous week"
              className={ARROW}
            >
              <Icon name="previous" className="size-5" />
            </button>
            <p aria-live="polite" className="min-w-26 px-1 text-center text-sm font-medium tabular-nums">
              {formatDateRange(start, addDays(start, 6), { day: 'numeric', month: 'short' })}
            </p>
            <button
              type="button"
              disabled={weeksAgo === 0}
              onClick={() => setWeeksAgo(weeksAgo - 1)}
              aria-label="Next week"
              title="Next week"
              className={ARROW}
            >
              <Icon name="next" className="size-5" />
            </button>
          </nav>
        </div>
      </header>

      {loadError}
      {week.error && (
        <LoadError message={`Couldn't load this week: ${week.error.message}`} onRetry={week.refetch} />
      )}

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        {week.data ? (
          // Shows the last week, dimmed, while the new one loads.
          <div
            aria-busy={week.isPlaceholderData}
            className={`space-y-5 transition-opacity ${week.isPlaceholderData ? 'opacity-60' : ''}`}
          >
            <WeekGrid
              habits={data.habits}
              days={week.data.days}
              habitDays={week.data.habitDays}
              today={data.today}
            />
            {data.bonusPrize && progress.length > 0 && (
              <BonusCard
                habits={data.habits}
                progress={progress}
                prize={data.bonusPrize}
                ready={bonusEarned}
              />
            )}
          </div>
        ) : (
          week.isPending && <p className="text-muted">Loading…</p>
        )}

        <StreaksCard habits={data.habits} streaks={data.streaks} />
      </div>
    </div>
  )
}
