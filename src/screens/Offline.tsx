import { onlineManager } from '@tanstack/react-query'
import { useEffect } from 'react'
import fox from '../assets/fox.svg'

/**
 * Shows instead of Login when there's no session while offline. The user may still be
 * signed in, because an expired session can't be renewed without a connection.
 */
export function Offline() {
  // Supabase remembers a failed renewal for a while, so start fresh.
  useEffect(
    () =>
      onlineManager.subscribe((online) => {
        if (online) window.location.reload()
      }),
    [],
  )

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-sm space-y-6 rounded-4xl border border-line bg-card p-6 text-center">
        <div className="fox-scene -mx-6 mb-(--fade) -mt-6 rounded-t-[calc(2rem-1px)] p-6 pb-3">
          <img src={fox} alt="" className="fox-mat mx-auto w-56" />
        </div>
        <div role="status">
          <h1 className="text-3xl font-medium">You're offline</h1>
          <p className="mt-1 text-sm text-muted">
            Metanoia needs a connection. It will open when you're back online.
          </p>
        </div>
      </div>
    </main>
  )
}
