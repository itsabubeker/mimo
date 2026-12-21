import { formatDate } from '../lib/format'
import type { DayStatus } from '../lib/useToday'
import { Icon, type IconName } from './Icon'

const LOOKS: Record<DayStatus, { label: string; circle: string; icon?: IconName }> = {
  done: { label: 'Done', circle: 'bg-ink text-white', icon: 'check' },
  rest: { label: 'Rest', circle: 'bg-lilac', icon: 'moon' },
  miss: { label: 'Missed', circle: 'bg-rose', icon: 'cross' },
  pending: { label: 'Today', circle: 'border-2 border-violet' },
  empty: { label: '', circle: 'bg-mist' },
}

type DayProps = {
  day: string
  status: DayStatus
  /** Size of the circle. */
  circleClassName?: string
  /** Added to the status label, like sr-only to hide it on small screens. */
  labelClassName?: string
}

/** The weekday, a circle for the day's status and its label. */
export function DayMark({ day, status, circleClassName = 'size-9', labelClassName = '' }: DayProps) {
  const { label, circle, icon } = LOOKS[status]
  return (
    <>
      <p className="text-muted">{formatDate(day, { weekday: 'short' })}</p>
      <p
        className={`mx-auto grid place-items-center rounded-full text-sm font-medium ${circleClassName} ${circle}`}
      >
        {icon ? <Icon name={icon} className="size-4.5" /> : formatDate(day, { day: 'numeric' })}
      </p>
      <p className={`min-h-4 ${labelClassName}`}>{label}</p>
    </>
  )
}

type Props = { week: { day: string; status: DayStatus }[]; streak: number }

export function WeekCard({ week, streak }: Props) {
  return (
    <section className="min-w-0 flex-1 basis-80 rounded-3xl border border-line bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium">This week</h2>
        <p className="flex items-center gap-1.5 rounded-full bg-peach py-1 pr-3 pl-2 text-xs font-medium">
          <Icon name="flame" className="size-4" />
          {streak}-day streak
        </p>
      </div>
      <ol className="mt-5 grid grid-cols-7 text-center text-xs">
        {week.map(({ day, status }) => (
          <li key={day} className="space-y-1.5">
            <DayMark day={day} status={status} />
          </li>
        ))}
      </ol>
    </section>
  )
}
