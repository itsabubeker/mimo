import { type FormEvent, useState } from 'react'
import { REWARD_COVERS, REWARD_DEFAULT } from '../lib/covers'
import { type RewardRow, useSaveRow } from '../lib/useSettings'
import { Button } from './Button'
import { CoverPicker } from './CoverPicker'
import { ErrorNote, Field, NumberField } from './Field'

type Props = {
  /** Null for a new reward. */
  reward: RewardRow | null
  /** Archived ones too. */
  rewards: RewardRow[]
  /** The weekly bonus pays with it, so it can't be archived. */
  isBonus: boolean
  close: () => void
}

export function RewardEditor({ reward, rewards, isBonus, close }: Props) {
  const save = useSaveRow('rewards')
  const archive = useSaveRow('rewards')
  const [name, setName] = useState(reward?.name ?? '')
  // Empty for the default.
  const [cover, setCover] = useState(reward?.cover ?? '')
  const [unit, setUnit] = useState(reward?.unit ?? '')
  const [cost, setCost] = useState(reward ? String(reward.cost) : '')
  const [dailyCap, setDailyCap] = useState(reward?.daily_cap == null ? '' : String(reward.daily_cap))
  const busy = save.isPending || archive.isPending

  function submit(event: FormEvent) {
    event.preventDefault()
    const values = {
      name: name.trim(),
      cover: cover || null,
      unit: unit.trim() || null,
      cost: Number(cost),
      daily_cap: dailyCap.trim() === '' ? null : Number(dailyCap),
    }
    const nextOrder = Math.max(0, ...rewards.map((other) => other.sort_order)) + 1
    save.mutate(
      { id: reward?.id ?? null, values: reward ? values : { ...values, sort_order: nextOrder } },
      { onSuccess: close },
    )
  }

  return (
    <form onSubmit={submit} className="@container space-y-4">
      <CoverPicker
        covers={REWARD_COVERS}
        fallback={REWARD_DEFAULT}
        value={cover}
        onChange={setCover}
      />

      <div className="grid gap-4 @lg:grid-cols-2 @3xl:grid-cols-4">
        <Field
          label="Name"
          required
          maxLength={60}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Field
          label="Unit"
          placeholder="Optional, like hr or episode"
          maxLength={20}
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
        />
        <NumberField
          label="Cost"
          required
          min="0"
          suffix={unit.trim() ? `pts per ${unit.trim()}` : 'pts'}
          value={cost}
          onChange={(event) => setCost(event.target.value)}
        />
        <NumberField
          label="Daily limit"
          min="1"
          placeholder="No limit"
          suffix={unit.trim() ? `${unit.trim()} a day` : 'a day'}
          hint="The weekly bonus doesn't count toward it."
          value={dailyCap}
          onChange={(event) => setDailyCap(event.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" busy={save.isPending} disabled={archive.isPending}>
          {reward ? 'Save' : 'Add reward'}
        </Button>
        <Button look="secondary" disabled={busy} onClick={close}>
          Cancel
        </Button>
        {reward && (
          <Button
            look="secondary"
            busy={archive.isPending}
            disabled={save.isPending || isBonus}
            onClick={() => archive.mutate({ id: reward.id, values: { archived: true } })}
            className="ml-auto"
          >
            Archive
          </Button>
        )}
      </div>
      {reward && (
        <p className="text-xs text-muted">
          {isBonus
            ? 'The weekly bonus pays with this reward. Pick another one under Rules to archive it.'
            : 'Archiving hides the reward. Rewards you already redeemed stay. You can restore it later.'}
        </p>
      )}

      {save.isError && <ErrorNote>Couldn't save: {save.error.message}</ErrorNote>}
      {archive.isError && <ErrorNote>Couldn't archive: {archive.error.message}</ErrorNote>}
    </form>
  )
}
