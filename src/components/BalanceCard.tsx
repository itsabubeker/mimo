import type { ReactNode } from 'react'
import fox from '../assets/fox.svg'
import { Meter } from './Meter'
import { Pop } from './Pop'

/** Goes first on phones, so its siblings need a higher order. */
export function BalanceCard({
  balance,
  cap,
  children,
}: {
  balance: number
  cap: number
  children?: ReactNode
}) {
  return (
    <section
      aria-label="Points"
      className="order-1 rounded-3xl border border-line"
    >
      <div className="fox-scene flex items-center justify-between gap-4 rounded-t-[calc(1.5rem-1px)] before:mask-none p-5 pb-3 lg:flex-col lg:items-stretch">
        <div className="self-start">
          <h2 className="text-lg font-medium">Balance</h2>
          <p className="text-muted">
            <span className="text-5xl font-medium text-ink">
              <Pop value={balance} />
            </span> /{' '}
            {cap} points
          </p>
        </div>
        <img src={fox} alt="" className="fox-mat w-32 shrink-0 lg:w-full" />
      </div>
      <div className="relative rounded-b-[calc(1.5rem-1px)] bg-linear-to-b from-grass to-grass-low p-5 pt-2">
        <div className="rounded-full bg-card p-1.5">
          <Meter value={balance} max={cap} className="h-2.5" fillClassName="bg-violet" />
        </div>
        {children}
      </div>
    </section>
  )
}
