import { BalanceCard } from '../components/BalanceCard'
import { FreeRewardCard } from '../components/FreeRewardCard'
import { LoadError } from '../components/LoadError'
import { RedeemedCard } from '../components/RedeemedCard'
import { RewardCard } from '../components/RewardCard'
import { useToday } from '../lib/useToday'

export function Rewards() {
  const { data, error, isPending, refetch } = useToday()

  if (isPending) return <p className="text-muted">Loading…</p>

  const loadError = error && (
    <LoadError message={`Couldn't load your rewards: ${error.message}`} onRetry={refetch} />
  )
  if (!data) return loadError

  // The weekly bonus is separate from the daily cap.
  const usedToday = (rewardId: string) =>
    data.redemptions
      .filter((row) => row.reward_id === rewardId && !row.bonus_week)
      .reduce((total, row) => total + row.quantity, 0)

  return (
    <div className="space-y-5">
      <h1 className="on-pattern text-3xl">Rewards</h1>

      {loadError}

      {/* Phones stack every card by its order. Wider screens split them into two columns. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="contents lg:block lg:space-y-5">
          {data.bonusReady && data.bonusPrize && <FreeRewardCard prize={data.bonusPrize} cover={data.bonusCover} />}

          <section aria-label="All rewards" className="@container order-3">
            {data.rewards.length === 0 ? (
              <p className="text-sm text-muted">You don't have any rewards yet.</p>
            ) : (
              <ul className="grid gap-4 @lg:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4 @7xl:grid-cols-5">
                {data.rewards.map((reward) => (
                  <RewardCard
                    key={reward.id}
                    reward={reward}
                    balance={data.balance}
                    used={usedToday(reward.id)}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="contents lg:block lg:space-y-5">
          <BalanceCard balance={data.balance} cap={data.balanceCap} />
          <RedeemedCard redemptions={data.redemptions} />
        </div>
      </div>
    </div>
  )
}
