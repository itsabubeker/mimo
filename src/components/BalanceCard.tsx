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
      className="confetti order-1 rounded-3xl border border-line bg-linear-to-b from-lime to-white p-5"
    >
      <div className="flex items-center justify-between gap-4 lg:flex-col lg:items-stretch">
        <div>
          <h2 className="text-lg font-medium">Balance</h2>
          <p className="text-muted">
            <span className="text-5xl font-medium text-ink">
              <Pop value={balance} />
            </span> /{' '}
            {cap} points
          </p>
        </div>
        <img src={fox} alt="" className="w-32 shrink-0 lg:w-full" />
      </div>
      <Meter value={balance} max={cap} className="mt-4 h-2.5" fillClassName="bg-violet" />
      {children}
    </section>
  )
}
