import { hideToast, useToast } from '../lib/toast'
import { Icon } from './Icon'

/** Shows the message from showToast. Above the bottom bar on phones, at the bottom on PCs. */
export function Toaster() {
  const toast = useToast()

  return (
    // Always on the page, so screen readers read out each message that appears in it.
    <div
      role="alert"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-20 flex justify-center md:bottom-6"
    >
      {toast && (
        // A new key replays the animation when a message replaces another.
        <div
          key={toast.id}
          className="pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl bg-ink py-2 pr-2 pl-4 text-sm text-on-ink shadow-lg motion-safe:animate-enter"
        >
          <p className="min-w-0 flex-1">{toast.text}</p>
          <button
            type="button"
            onClick={hideToast}
            aria-label="Dismiss"
            className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-on-ink/15 focus-visible:outline-on-ink"
          >
            <Icon name="cross" className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}
