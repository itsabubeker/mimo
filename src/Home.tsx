import type { User } from '@supabase/supabase-js'
import { useQuery } from '@tanstack/react-query'
import { type CSSProperties, useState } from 'react'
import { Icon, type IconName } from './components/Icon'
import { LoadError } from './components/LoadError'
import { OfflineMessage } from './components/OfflineMessage'
import { Toaster } from './components/Toaster'
import { supabase } from './lib/supabase'
import { Rewards } from './screens/Rewards'
import { Settings } from './screens/Settings'
import { Today } from './screens/Today'
import { Week } from './screens/Week'

const TABS = ['Today', 'Rewards', 'Week', 'Settings'] as const

const TAB_ICONS: Record<(typeof TABS)[number], IconName> = {
  Today: 'today',
  Rewards: 'rewards',
  Week: 'week',
  Settings: 'settings',
}

// The size and steps must match the tab buttons.
const DROP =
  'absolute inset-y-1.5 left-1.5 w-[calc((100%-0.75rem)/4)] translate-x-[calc(var(--tab)*100%)] rounded-full bg-ink ease-[cubic-bezier(0.3,0.8,0.3,1)] motion-safe:transition-transform md:inset-y-auto md:top-1.5 md:size-10 md:translate-x-0 md:translate-y-[calc(var(--tab)*3rem)]'

/**
 * Flows to the open tab, set by --tab. A smaller drop trails behind the main one, and
 * the filter joins them like liquid while they're close. At rest it hides under the main one.
 */
function LiquidHighlight() {
  return (
    <>
      <svg aria-hidden className="absolute size-0">
        <filter id="liquid" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          {/* Sharpens the blur back into an edge, which leaves a neck between the drops. */}
          <feColorMatrix
            in="blur"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9.5"
            result="joined"
          />
          <feMerge>
            <feMergeNode in="joined" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </svg>
      <span aria-hidden className="absolute inset-0" style={{ filter: 'url(#liquid)' }}>
        <span className={`${DROP} scale-75 duration-600`} />
        <span className={`${DROP} duration-350`} />
      </span>
    </>
  )
}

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

  // Google provides the name.
  const name = (user.user_metadata.full_name as string | undefined)?.split(' ')[0]

  return (
    <div className="mx-auto max-w-[112rem] md:flex md:gap-7 md:p-6">
      {/* A floating bar on phones, an icon rail on anything wider. */}
      <div className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-10 md:sticky md:inset-x-auto md:top-6 md:bottom-auto md:shrink-0 md:space-y-6 md:self-start">
        <img src="/favicon.svg" alt="Metanoia" className="hidden size-13 md:block" />
        <nav
          style={{ '--tab': TABS.indexOf(tab) } as CSSProperties}
          className="relative flex rounded-full bg-card p-1.5 ring-1 ring-line shadow-lg md:w-13 md:flex-col md:gap-2 md:shadow-none"
        >
          <LiquidHighlight />
          {TABS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setTab(option)}
              aria-current={tab === option ? 'page' : undefined}
              title={option}
              className={`group relative flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-xs transition-colors duration-250 md:size-10 md:flex-none md:justify-center md:py-0 ${tab === option ? 'text-on-ink' : 'text-muted hover:bg-mist hover:text-ink'}`}
            >
              <Icon name={TAB_ICONS[option]} className="size-5 transition-transform motion-safe:group-active:scale-85" />
              <span className="md:sr-only">{option}</span>
            </button>
          ))}
        </nav>
      </div>

      <Toaster />

      <main className="min-w-0 flex-1 p-4 max-md:overflow-x-clip pb-32 md:p-0">
        <OfflineMessage />
        {tab === 'Settings' ? (
          // Sign out works even if setup failed. Everything else waits for it.
          <Settings email={user.email} ready={setup.isSuccess} />
        ) : setup.isError ? (
          <LoadError
            message={`Couldn't load your account: ${setup.error.message}`}
            onRetry={setup.refetch}
          />
        ) : setup.isPending ? (
          <p className="text-muted">Loading…</p>
        ) : tab === 'Today' ? (
          <Today name={name} />
        ) : tab === 'Rewards' ? (
          <Rewards />
        ) : (
          <Week />
        )}
      </main>
    </div>
  )
}
