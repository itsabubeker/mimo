import { type FormEvent, useState } from 'react'
import { plural } from '../lib/format'
import { type RewardRow, type Rules, useSaveRules } from '../lib/useSettings'
import { Button } from './Button'
import { ErrorNote, Note, NumberField, SelectField } from './Field'

type Props = {
  rules: Rules
  /** Archived ones too. */
  rewards: RewardRow[]
}

const HOURS = Array.from({ length: 24 }, (_, hour) => ({
  hour,
  // Like "4 am", in the device's own style.
  label: new Date(Date.UTC(2000, 0, 1, hour)).toLocaleTimeString(undefined, {
    hour: 'numeric',
    timeZone: 'UTC',
  }),
}))

export function RulesCard({ rules, rewards }: Props) {
  const save = useSaveRules(rules.user_id)
  const [balanceCap, setBalanceCap] = useState(String(rules.balance_cap))
  const [timezone, setTimezone] = useState(rules.timezone)
  const [dayStart, setDayStart] = useState(String(rules.day_start_hour))
  const [restDays, setRestDays] = useState(String(rules.rest_days_per_week))
  const [bonusReward, setBonusReward] = useState(rules.weekly_bonus_reward_id ?? '')
  const [bonusQuantity, setBonusQuantity] = useState(String(rules.weekly_bonus_quantity))
  const [bonusWeeks, setBonusWeeks] = useState(String(rules.weekly_bonus_valid_weeks))

  // Some browsers leave out zones like UTC, so the saved one is always there.
  const timezones = [...new Set([rules.timezone, ...Intl.supportedValuesOf('timeZone')])].sort()
  const bonusOptions = rewards.filter(
    (reward) => !reward.archived || reward.id === rules.weekly_bonus_reward_id,
  )
  const bonusUnit = bonusOptions.find((reward) => reward.id === bonusReward)?.unit

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate({
      balance_cap: Number(balanceCap),
      timezone,
      day_start_hour: Number(dayStart),
      rest_days_per_week: Number(restDays),
      weekly_bonus_reward_id: bonusReward || null,
      // Kept while there's no bonus, so they're there if you turn it back on.
      weekly_bonus_quantity: Number(bonusQuantity),
      weekly_bonus_valid_weeks: Number(bonusWeeks),
    })
  }

  return (
    <section aria-label="Rules" className="rounded-3xl border border-line bg-card p-5">
      <h2 className="text-lg font-medium">Rules</h2>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <NumberField
          label="Balance cap"
          required
          min="1"
          suffix="pts"
          hint="Points that don't fit when you log are lost."
          value={balanceCap}
          onChange={(event) => setBalanceCap(event.target.value)}
        />
        <SelectField
          label="Timezone"
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
        >
          {timezones.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replaceAll('_', ' ')}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="A new day starts at"
          hint="Before then, it's still the day before."
          value={dayStart}
          onChange={(event) => setDayStart(event.target.value)}
        >
          {HOURS.map(({ hour, label }) => (
            <option key={hour} value={hour}>
              {label}
            </option>
          ))}
        </SelectField>
        <NumberField
          label="Rest days"
          required
          min="0"
          max="7"
          suffix="a week"
          hint="Days that count without the habits that are skippable on rest days."
          value={restDays}
          onChange={(event) => setRestDays(event.target.value)}
        />

        <div className="space-y-4 rounded-2xl border border-line p-4">
          <SelectField
            label="Weekly bonus"
            hint="Earned by meeting each habit's days for the weekly bonus. Set those on the habit."
            value={bonusReward}
            onChange={(event) => setBonusReward(event.target.value)}
          >
            <option value="">No weekly bonus</option>
            {bonusOptions.map((reward) => (
              <option key={reward.id} value={reward.id}>
                {reward.name}
              </option>
            ))}
          </SelectField>
          {bonusReward && (
            <>
              <NumberField
                label="Bonus amount"
                required
                min="1"
                suffix={bonusUnit ?? '×'}
                value={bonusQuantity}
                onChange={(event) => setBonusQuantity(event.target.value)}
              />
              <NumberField
                label="Lasts for"
                required
                min="0"
                max="8"
                suffix={`more ${plural(Number(bonusWeeks), 'week')}`}
                hint="After the week it's earned in. 1 means until the end of the next week."
                value={bonusWeeks}
                onChange={(event) => setBonusWeeks(event.target.value)}
              />
            </>
          )}
        </div>

        {Number(restDays) !== rules.rest_days_per_week && (
          <Note>
            Saving recalculates your past streaks with the new number of rest days. Points you
            already earned stay the same.
          </Note>
        )}

        <Button type="submit" busy={save.isPending} done={save.isSuccess}>
          Save rules
        </Button>
        {save.isError && <ErrorNote>Couldn't save: {save.error.message}</ErrorNote>}
      </form>
    </section>
  )
}
