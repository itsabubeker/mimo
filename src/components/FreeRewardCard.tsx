import { rewardCover } from '../lib/covers'
import { useRewardAction } from '../lib/useToday'
import { Button } from './Button'

/** The weekly bonus, once it's earned. The prize is like "3 hr of Factorio". */
export function FreeRewardCard({ prize, cover }: { prize: string; cover: string | null }) {
  const action = useRewardAction()
  const style = rewardCover(cover)

  return (
    <section
      className={`confetti order-2 rounded-3xl border border-line p-5 motion-safe:animate-enter ${style.tile}`}
    >
      <div className="flex flex-wrap items-center gap-4">
        <img src={style.image} alt="" className="size-16 shrink-0" />
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="font-medium">Weekly bonus earned</h2>
          <p className="text-sm text-muted">
            Get {prize} for free. It doesn't count toward the daily limit.
          </p>
        </div>
        <Button busy={action.isPending} onClick={() => action.mutate({ type: 'bonus' })}>
          Use bonus
        </Button>
      </div>
      {action.isError && (
        <p role="alert" className="mt-3 rounded-xl bg-rose px-3 py-2 text-xs motion-safe:animate-enter">
          {action.error.message}
        </p>
      )}
    </section>
  )
}
