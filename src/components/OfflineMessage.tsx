import { useOnline } from '../lib/useOnline'

/** Shows above every screen while offline. Loads and taps wait, then finish once back online. */
export function OfflineMessage() {
  const online = useOnline()

  return (
    // Always on the page, so screen readers read out the message when it appears.
    <div role="status">
      {!online && (
        <p className="mb-5 rounded-3xl bg-peach p-5 text-sm motion-safe:animate-enter">
          You're offline. Keep the app open and it will catch up when you're back online.
        </p>
      )}
    </div>
  )
}
