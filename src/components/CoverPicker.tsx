import { type CSSProperties, type ToggleEvent, useId } from 'react'
import type { Cover } from '../lib/covers'
import { Icon } from './Icon'

type Props = {
  covers: Cover[]
  /** Shown first. Picking it saves no cover. */
  fallback: Cover
  /** A cover id, or empty for the default. */
  value: string
  onChange: (id: string) => void
}

/** A button showing the cover, which opens the covers in a popover. */
export function CoverPicker({ covers, fallback, value, onChange }: Props) {
  const id = useId()
  const popoverId = `${id}-covers`
  // Ties the popover to its button. Anchor names can't have the colons useId may return.
  const anchor = `--cover-${id.replace(/[^\w-]/g, '')}`
  const current = covers.find((cover) => cover.id === value) ?? fallback

  // Starts on the picked cover, so the keyboard picks up from there.
  function focusPicked(event: ToggleEvent<HTMLDivElement>) {
    if (event.newState === 'open') {
      event.currentTarget.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
    }
  }

  return (
    <div className="min-w-0">
      <p id={`${id}-label`} className="mb-1 px-1 text-xs font-medium text-muted">
        Cover
      </p>
      <button
        type="button"
        popoverTarget={popoverId}
        aria-labelledby={`${id}-label ${id}-value`}
        style={{ anchorName: anchor } as CSSProperties}
        className="group flex items-center gap-3 rounded-2xl border border-line p-1.5 pr-4 text-sm transition-colors hover:bg-mist"
      >
        <span className={`grid h-12 w-16 shrink-0 place-items-center rounded-xl ${current.tile}`}>
          <img
            src={current.image}
            alt=""
            className="h-9 transition-transform motion-safe:group-active:scale-90"
          />
        </span>
        <span id={`${id}-value`}>
          {current.label}
          {current.id === null && <span className="text-muted"> (default)</span>}
        </span>
        <Icon name="down" className="ml-2 size-4 text-muted" />
      </button>

      <div
        id={popoverId}
        popover="auto"
        onToggle={focusPicked}
        style={{ positionAnchor: anchor } as CSSProperties}
        className="popover-below w-[min(23rem,calc(100vw-2rem))] rounded-3xl border border-line bg-card p-4 text-ink shadow-lg motion-safe:animate-enter"
      >
        <h3 className="text-sm font-medium">Pick a cover</h3>
        <p className="mb-3 text-xs text-muted">The first one is the default, used when you don't pick one.</p>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-2.5">
          {[fallback, ...covers].map((cover) => {
            const picked = cover === current
            return (
              <li key={cover.id ?? ''}>
                <button
                  type="button"
                  aria-pressed={picked}
                  title={cover.label}
                  onClick={(event) => {
                    onChange(cover.id ?? '')
                    // Focus goes back to the cover button.
                    event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover()
                  }}
                  className={`group relative grid h-14 w-full place-items-center rounded-xl ${cover.tile} ${picked ? 'ring-2 ring-ink ring-offset-2 ring-offset-card' : ''}`}
                >
                  <img
                    src={cover.image}
                    alt=""
                    className="h-10 transition-transform motion-safe:group-active:scale-90"
                  />
                  <span className="sr-only">
                    {cover.label}
                    {cover.id === null && ' (default)'}
                  </span>
                  {picked && (
                    <span
                      aria-hidden
                      className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-ink text-on-ink"
                    >
                      <Icon name="check" className="size-3.5" />
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
