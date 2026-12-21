import { plural } from '../lib/format'
import { rewardStyle } from '../lib/rewardStyle'
import type { Reward } from '../lib/useToday'

/** Shows what the balance can buy. Redeeming happens on the Rewards screen. */
export function RewardsCard({ rewards, balance }: { rewards: Reward[]; balance: number }) {
  return (
    <section className="order-3 rounded-3xl border border-line bg-white p-5">
      <h2 className="font-medium">Your points can buy</h2>
      <ul className="mt-4 space-y-3">
        {rewards.map((reward) => {
          const style = rewardStyle(reward.name)
          const missing = reward.cost - balance
          return (
            <li key={reward.id} className="flex items-center gap-3">
              <div className={`shrink-0 rounded-2xl p-2 ${style.tile}`}>
                <img src={style.image} alt="" className="size-9" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium wrap-break-word">{reward.name}</p>
                <p className="text-xs text-muted">
                  {reward.cost} {plural(reward.cost, 'pt')}
                  {reward.unit && ` per ${reward.unit}`}
                </p>
              </div>
              <p
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${missing > 0 ? 'bg-mist' : 'bg-mint'}`}
              >
                {missing > 0 ? `${missing} more` : 'Enough'}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
