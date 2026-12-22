import { type FormEvent, useId, useState } from 'react'
import { HABIT_COVERS, HABIT_DEFAULT } from '../lib/covers'
import { type HabitRow, useSaveRow } from '../lib/useSettings'
import { Button } from './Button'
import { CoverPicker } from './CoverPicker'
import { CheckField, ErrorNote, Field, Note, NumberField, SelectField } from './Field'

type Props = {
  /** Null for a new habit. */
  habit: HabitRow | null
  /** Archived ones too. */
  habits: HabitRow[]
  close: () => void
}

type Form = {
  name: string
  /** Empty for the default. */
  cover: string
  details: string
  unit: string
  target: string
  min_amount: string
  points_per_unit: string
  unit_size: string
  daily_max_points: string
  weekly_target: string
  blocked_by_habit_id: string
  in_min_day: boolean
  rest_day_exempt: boolean
}

const text = (value: number | string | null | undefined) => (value == null ? '' : String(value))
const optional = (value: string) => (value.trim() === '' ? null : Number(value))

function toForm(habit: HabitRow | null): Form {
  return {
    name: text(habit?.name),
    cover: text(habit?.cover),
    details: text(habit?.details),
    unit: text(habit?.unit),
    target: text(habit?.target),
    min_amount: text(habit?.min_amount),
    points_per_unit: text(habit?.points_per_unit ?? 1),
    unit_size: text(habit?.unit_size),
    daily_max_points: text(habit?.daily_max_points),
    weekly_target: text(habit?.weekly_target),
    blocked_by_habit_id: text(habit?.blocked_by_habit_id),
    in_min_day: habit?.in_min_day ?? false,
    rest_day_exempt: habit?.rest_day_exempt ?? false,
  }
}

function toValues(form: Form) {
  return {
    name: form.name.trim(),
    cover: form.cover || null,
    details: form.details.trim() || null,
    unit: form.unit.trim(),
    target: Number(form.target),
    min_amount: Number(form.min_amount),
    points_per_unit: Number(form.points_per_unit),
    unit_size: Number(form.unit_size),
    daily_max_points: optional(form.daily_max_points),
    weekly_target: optional(form.weekly_target),
    blocked_by_habit_id: form.blocked_by_habit_id || null,
    in_min_day: form.in_min_day,
    rest_day_exempt: form.rest_day_exempt,
  }
}

type Values = ReturnType<typeof toValues>

// The streak rules read these for every past day, so a change recalculates past streaks.
const STREAK_RULES = [
  'min_amount',
  'in_min_day',
  'rest_day_exempt',
  'weekly_target',
  'blocked_by_habit_id',
] as const satisfies (keyof Values)[]
// Points are worked out when you log and then kept.
const POINT_RULES = [
  'unit_size',
  'points_per_unit',
  'daily_max_points',
  'blocked_by_habit_id',
] as const satisfies (keyof Values)[]

// Amounts that can't be zero, like 1.5 hr.
const AMOUNT = { type: 'number', inputMode: 'decimal', min: '0.01', step: 'any', required: true } as const

export function HabitEditor({ habit, habits, close }: Props) {
  const save = useSaveRow('habits')
  const archive = useSaveRow('habits')
  const [form, setForm] = useState(() => toForm(habit))
  const unitsId = useId()

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm({ ...form, [key]: value })
  const values = toValues(form)
  const changed = (keys: readonly (keyof Values)[]) =>
    habit !== null && keys.some((key) => values[key] !== habit[key])

  // A habit it can be blocked by. Keeps an archived one that's already picked.
  const blockers = habits.filter(
    (other) =>
      other.id !== habit?.id && (!other.archived || other.id === habit?.blocked_by_habit_id),
  )
  const unit = form.unit.trim() || undefined
  const busy = save.isPending || archive.isPending

  function submit(event: FormEvent) {
    event.preventDefault()
    const nextOrder = Math.max(0, ...habits.map((other) => other.sort_order)) + 1
    save.mutate(
      { id: habit?.id ?? null, values: habit ? values : { ...values, sort_order: nextOrder } },
      { onSuccess: close },
    )
  }

  return (
    <form onSubmit={submit} className="@container space-y-4">
      <CoverPicker
        covers={HABIT_COVERS}
        fallback={HABIT_DEFAULT}
        value={form.cover}
        onChange={(cover) => set('cover', cover)}
      />

      <div className="grid gap-4 @lg:grid-cols-2 @3xl:grid-cols-3">
        <Field
          label="Name"
          required
          maxLength={60}
          value={form.name}
          onChange={(event) => set('name', event.target.value)}
        />
        <Field
          label="Details"
          placeholder="Optional, like 8-10 focused hrs"
          maxLength={120}
          value={form.details}
          onChange={(event) => set('details', event.target.value)}
        />
        <Field
          label="Unit"
          required
          maxLength={20}
          list={unitsId}
          hint="Units min and hr are logged as a number. Anything else is logged one at a time."
          value={form.unit}
          onChange={(event) => set('unit', event.target.value)}
        />
        <datalist id={unitsId}>
          {['min', 'hr', 'block', 'session'].map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>

        <Field
          {...AMOUNT}
          label="Daily goal"
          suffix={unit}
          value={form.target}
          onChange={(event) => set('target', event.target.value)}
        />
        <Field
          {...AMOUNT}
          label="Counts from"
          suffix={unit}
          hint="The least that makes the day count for streaks."
          value={form.min_amount}
          onChange={(event) => set('min_amount', event.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Points"
            required
            min="0"
            suffix="pts"
            value={form.points_per_unit}
            onChange={(event) => set('points_per_unit', event.target.value)}
          />
          <Field
            {...AMOUNT}
            label="For every"
            suffix={unit}
            value={form.unit_size}
            onChange={(event) => set('unit_size', event.target.value)}
          />
        </div>

        <NumberField
          label="Most points a day"
          min="0"
          placeholder="No limit"
          suffix="pts"
          value={form.daily_max_points}
          onChange={(event) => set('daily_max_points', event.target.value)}
        />
        <NumberField
          label="Days for the weekly bonus"
          min="1"
          max="7"
          placeholder="Not part of it"
          suffix="a week"
          hint="Without the minimum day, its streak counts weeks."
          value={form.weekly_target}
          onChange={(event) => set('weekly_target', event.target.value)}
        />
        <SelectField
          label="Earns nothing on days with"
          value={form.blocked_by_habit_id}
          onChange={(event) => set('blocked_by_habit_id', event.target.value)}
        >
          <option value="">No other habit</option>
          {blockers.map((other) => (
            <option key={other.id} value={other.id}>
              {other.name}
              {other.archived ? ' (archived)' : ''}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="grid gap-3 @lg:grid-cols-2">
        <CheckField
          label="Part of the minimum day"
          hint="Needed every day for the overall streak."
          checked={form.in_min_day}
          onChange={(event) => set('in_min_day', event.target.checked)}
        />
        <CheckField
          label="Skippable on rest days"
          hint="A rest day can stand in for it."
          checked={form.rest_day_exempt}
          onChange={(event) => set('rest_day_exempt', event.target.checked)}
        />
      </div>

      {changed(STREAK_RULES) ? (
        <Note>
          Saving recalculates your past streaks and weekly bonuses with the new rules. Points you
          already earned stay the same.
        </Note>
      ) : (
        changed(POINT_RULES) && (
          <Note>New points count from your next log. Points you already earned stay the same.</Note>
        )
      )}
      {changed(['unit']) && (
        <Note>Past logs keep their numbers, so they'll be read in the new unit.</Note>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" busy={save.isPending} disabled={archive.isPending}>
          {habit ? 'Save' : 'Add habit'}
        </Button>
        <Button look="secondary" disabled={busy} onClick={close}>
          Cancel
        </Button>
        {habit && (
          <Button
            look="secondary"
            busy={archive.isPending}
            disabled={save.isPending}
            onClick={() => archive.mutate({ id: habit.id, values: { archived: true } })}
            className="ml-auto"
          >
            Archive
          </Button>
        )}
      </div>
      {habit && (
        <p className="text-xs text-muted">
          Archiving hides the habit from Today and Week and recalculates your past streaks without
          it. You can restore it later.
        </p>
      )}

      {save.isError && <ErrorNote>Couldn't save: {save.error.message}</ErrorNote>}
      {archive.isError && <ErrorNote>Couldn't archive: {archive.error.message}</ErrorNote>}
    </form>
  )
}
