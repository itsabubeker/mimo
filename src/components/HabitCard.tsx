import { type FormEvent, useState } from 'react'
import { isTimeUnit, plural, roundAmount, unitFor } from '../lib/format'
import { habitCover } from '../lib/covers'
import { showToast } from '../lib/toast'
import { type Habit, type Log, type Streak, useLogAction } from '../lib/useToday'
import { Button } from './Button'
import { Icon } from './Icon'
import { Meter } from './Meter'
import { Pop } from './Pop'

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

type Props = {
  habit: Habit
  date: string
  /** This habit's logs for the date. */
  logs: Log[]
  streak?: Streak
  /** Set when another habit logged that day stops this one from earning points. */
  blockedBy?: string
}

export function HabitCard({ habit, date, logs, streak, blockedBy }: Props) {
  const action = useLogAction(habit.id, date)
  const [input, setInput] = useState(String(habit.unit_size))

  const isTime = isTimeUnit(habit.unit)
  const amount = roundAmount(sum(logs.map((log) => log.amount)))
  const points = sum(logs.map((log) => log.points))
  const earned = sum(logs.map((log) => log.earned))
  const style = habitCover(habit.cover)
  const logging = action.variables?.type === 'log'

  function submit(event: FormEvent) {
    event.preventDefault()
    action.mutate({ type: 'log', amount: isTime ? Number(input) : 1 })
  }

  return (
    <li className="flex min-w-0 flex-col rounded-3xl border border-line bg-card p-2.5">
      <div className={`confetti rounded-2xl ${style.tile}`}>
        <img src={style.image} alt="" className="mx-auto h-28 py-2" />
        {amount >= habit.target && (
          <p className="absolute top-2.5 left-2.5 flex items-center gap-1 rounded-full bg-ink py-1 pr-2.5 pl-2 text-xs font-medium text-on-ink motion-safe:animate-badge">
            <Icon name="check" className="size-3.5" />
            Done
          </p>
        )}
        {points > 0 && (
          <p className="absolute top-2.5 right-2.5 rounded-full bg-card px-2.5 py-1 text-xs font-medium motion-safe:animate-badge">
            +<Pop value={points} /> {plural(points, 'pt')}
          </p>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 px-1.5 pt-3 pb-1.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 font-medium wrap-break-word">{habit.name}</h3>
            {streak && streak.streak > 0 && (
              <p className="flex shrink-0 items-center gap-1 pt-1 text-xs" title="Current streak">
                <Icon name="flame" className="size-3.5" />
                {streak.streak} {plural(streak.streak, streak.period)}
                <span className="sr-only"> in a row</span>
              </p>
            )}
          </div>
          {habit.details && <p className="text-xs text-muted">{habit.details}</p>}
        </div>

        <div className="mt-auto space-y-1.5">
          <p className="text-sm text-muted">
            <span className="text-xl font-medium text-ink">
              <Pop value={amount} />
            </span> / {habit.target}{' '}
            {unitFor(habit, habit.target)}
          </p>
          <Meter
            value={amount}
            max={habit.target}
            className="h-1.5"
            fillClassName={style.bar}
          />
        </div>

        <form onSubmit={submit} className="flex items-center gap-2">
          {isTime && (
            <label className="field pr-3 text-sm text-muted">
              {/* 16px text on phones, because iPhones zoom in on anything smaller. */}
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                required
                aria-label={`${habit.name} amount in ${habit.unit}`}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onFocus={(event) => event.target.select()}
                className="h-full w-14 [appearance:textfield] rounded-full pl-4 text-base text-ink outline-none md:text-sm [&::-webkit-inner-spin-button]:appearance-none"
              />
              {habit.unit}
            </label>
          )}
          <Button
            type="submit"
            busy={action.isPending && logging}
            done={action.isSuccess && logging}
            disabled={action.isPending && !logging}
          >
            {isTime ? 'Log' : `Log 1 ${habit.unit}`}
            <span className="sr-only"> of {habit.name}</span>
          </Button>
          {logs.length > 0 && (
            <Button
              look="secondary"
              busy={action.isPending && !logging}
              disabled={action.isPending && logging}
              // Undo is a small icon button, so its errors show in a toast.
              onClick={() =>
                action.mutate({ type: 'undo' }, { onError: (error) => showToast(error.message) })
              }
              aria-label={`Undo the latest ${habit.name} log`}
              title="Undo the latest log"
              className="group ml-auto w-10 shrink-0 px-0 motion-safe:animate-badge"
            >
              <Icon
                name="undo"
                className="size-4.5 transition-transform motion-safe:group-active:-rotate-30"
              />
            </Button>
          )}
        </form>

        {blockedBy && earned === 0 && (
          <p className="text-xs text-muted">Earns no points on a day with {blockedBy}.</p>
        )}
        {action.isError && logging && (
          <p role="alert" className="rounded-xl bg-rose px-3 py-2 text-xs motion-safe:animate-enter">
            {action.error.message}
          </p>
        )}
      </div>
    </li>
  )
}
