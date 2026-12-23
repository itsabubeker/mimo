import { useState } from 'react'
import { plural } from '../lib/format'
import { rewardCover } from '../lib/covers'
import { type Reward, useRewardAction } from '../lib/useToday'
import { Burst } from './Burst'
import { Button } from './Button'

type Props = {
  reward: Reward
  balance: number
  /** How many were redeemed today, without the weekly bonus. */
  used: number
}

export function RewardCard({ reward, balance, used }: Props) {
  const action = useRewardAction()
  const style = rewardCover(reward.cover)
  // Counts redeems, so each one plays the burst again. Null when it's not playing.
  const [burst, setBurst] = useState<number | null>(null)

  const left = reward.daily_cap === null ? null : Math.max(reward.daily_cap - used, 0)
  const missing = reward.cost - balance
  const reason =
    left === 0
      ? 'Daily limit reached. You can redeem more tomorrow.'
      : missing > 0
        ? `You need ${missing} more ${plural(missing, 'point')}.`
        : undefined

  return (
    <li className="flex min-w-0 flex-col rounded-3xl border border-line bg-card p-2.5">
      <div className={`confetti rounded-2xl ${style.tile}`}>
        <img src={style.image} alt="" className="mx-auto h-28 py-4" />
      </div>

      <div className="flex flex-1 flex-col gap-3 px-1.5 pt-3 pb-1.5">
        <h3 className="font-medium wrap-break-word">{reward.name}</h3>

        <div className="mt-auto">
          <p className="text-sm text-muted">
            <span className="text-xl font-medium text-ink">{reward.cost}</span>{' '}
            {plural(reward.cost, 'pt')}
            {reward.unit && ` per ${reward.unit}`}
          </p>
          <p className="text-xs text-muted">
            {left === null ? 'No daily limit' : `${left} of ${reward.daily_cap} left today`}
          </p>
        </div>

        <div className="relative self-start">
          <Button
            busy={action.isPending}
            done={action.isSuccess}
            // While busy, fresh data can arrive before the spinner stops.
            disabled={!action.isPending && reason !== undefined}
            onClick={() =>
              action.mutate(
                { type: 'redeem', rewardId: reward.id },
                // Runs when the spinner stops, so the burst comes with the check.
                { onSuccess: () => setBurst((count) => (count ?? 0) + 1) },
              )
            }
          >
            Redeem
            <span className="sr-only"> {reward.name}</span>
          </Button>
          {burst !== null && <Burst key={burst} onDone={() => setBurst(null)} />}
        </div>

        {reason && <p className="text-xs text-muted">{reason}</p>}
        {action.isError && (
          <p role="alert" className="rounded-xl bg-rose px-3 py-2 text-xs motion-safe:animate-enter">
            {action.error.message}
          </p>
        )}
      </div>
    </li>
  )
}
