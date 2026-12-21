import type { User } from '@supabase/supabase-js'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { supabase } from './lib/supabase'
import { Rewards } from './screens/Rewards'
import { Settings } from './screens/Settings'
import { Today } from './screens/Today'
import { Week } from './screens/Week'

const TABS = ['Today', 'Rewards', 'Week', 'Settings'] as const

export function Home({ user }: { user: User }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Today')

  // Creates the starting habits on the first sign-in and does nothing after that.
  const setup = useQuery({
    queryKey: ['setup', user.id],
    staleTime: Infinity,
    queryFn: async () => {
      const { error } = await supabase.rpc('seed_defaults', {
        p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      })
      if (error) throw error
      return true
    },
  })

  return (
    <>
      <main className="mx-auto max-w-xl p-4 pb-28">
        {tab === 'Settings' ? (
          <Settings email={user.email} />
        ) : setup.isError ? (
          <div role="alert" className="space-y-4">
            <p className="text-red-400">Couldn't load your account: {setup.error.message}</p>
            <button
              type="button"
              onClick={() => setup.refetch()}
              className="rounded-lg border border-neutral-700 px-4 py-2 hover:bg-neutral-900"
            >
              Try again
            </button>
          </div>
        ) : setup.isPending ? (
          <p className="text-neutral-400">Loading…</p>
        ) : tab === 'Today' ? (
          <Today />
        ) : tab === 'Rewards' ? (
          <Rewards />
        ) : (
          <Week />
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 border-t border-neutral-800 bg-neutral-950 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-xl">
          {TABS.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setTab(name)}
              aria-current={tab === name ? 'page' : undefined}
              className={`flex-1 py-4 text-sm ${tab === name ? 'font-semibold text-neutral-100' : 'text-neutral-400'}`}
            >
              {name}
            </button>
          ))}
        </div>
      </nav>
    </>
  )
}
