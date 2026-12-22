import gift from '../assets/rewards/default.svg'
import { plural } from '../lib/format'
import { rewardCover } from '../lib/covers'
import { type Redemption, useRewardAction } from '../lib/useToday'
import { Button } from './Button'
import { Icon } from './Icon'

function RedeemedItem({ redemption }: { redemption: Redemption }) {
  const action = useRewardAction()
  const { reward, quantity, cost } = redemption
  const style = rewardCover(reward.cover)

  return (
    <li className="motion-safe:animate-enter">
      <div className="flex items-center gap-3">
        <div className={`shrink-0 rounded-2xl p-2 ${style.tile}`}>
          <img src={style.image} alt="" className="size-9" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium wrap-break-word">{reward.name}</p>
          <p className="text-xs text-muted">
            {reward.unit ? `${quantity} ${reward.unit}` : `× ${quantity}`},{' '}
            {redemption.bonus_week ? 'weekly bonus' : `${cost} ${plural(cost, 'pt')}`},{' '}
            {new Date(redemption.created_at).toLocaleTimeString(undefined, {
              hour: 'numeric',
              minute: '2-digit',
            })}
          </p>
        </div>
        <Button
          look="secondary"
          busy={action.isPending}
          onClick={() => action.mutate({ type: 'undo', redemptionId: redemption.id })}
          aria-label={`Undo ${reward.name}`}
          title="Undo"
          className="group w-10 shrink-0 px-0"
        >
          <Icon
            name="undo"
            className="size-4.5 transition-transform motion-safe:group-active:-rotate-30"
          />
        </Button>
      </div>
      {action.isError && (
        <p role="alert" className="mt-2 rounded-xl bg-rose px-3 py-2 text-xs motion-safe:animate-enter">
          {action.error.message}
        </p>
      )}
    </li>
  )
}

export function RedeemedCard({ redemptions }: { redemptions: Redemption[] }) {
  return (
    <section className="order-4 rounded-3xl border border-line bg-card p-5">
      <h2 className="font-medium">Redeemed today</h2>
      {redemptions.length === 0 ? (
        <div className="py-4 text-center text-sm text-muted">
          <img src={gift} alt="" className="mx-auto mb-2 h-16" />
          Nothing yet. You can undo a reward here until the day ends.
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {redemptions.map((redemption) => (
            <RedeemedItem key={redemption.id} redemption={redemption} />
          ))}
        </ul>
      )}
    </section>
  )
}
