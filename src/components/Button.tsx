import type { ComponentProps } from 'react'
import { Icon } from './Icon'

const LOOKS = {
  primary: 'bg-ink text-on-ink enabled:hover:bg-ink-soft',
  secondary: 'bg-mist enabled:hover:bg-line',
}

type Props = ComponentProps<'button'> & {
  look?: keyof typeof LOOKS
  /** Swaps the label for a spinner and ignores clicks. */
  busy?: boolean
  /** Shows a check for a moment, then the label again. */
  done?: boolean
}

export function Button({
  look = 'primary',
  busy = false,
  done = false,
  type = 'button',
  className = '',
  onClick,
  children,
  ...props
}: Props) {
  return (
    <button
      {...props}
      type={type}
      // Not `disabled`, because that drops keyboard focus.
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      // Preventing the click also stops a form from submitting, even with Enter.
      onClick={busy ? (event) => event.preventDefault() : onClick}
      className={`btn ${LOOKS[look]} ${className}`}
    >
      {/* Stays in place while hidden, so the button keeps its width and its name. */}
      <span
        className={`inline-flex items-center transition-opacity ${busy ? 'opacity-0' : done ? 'animate-tick-label' : ''}`}
      >
        {children}
      </span>
      {busy && (
        <span
          aria-hidden
          className="absolute inset-0 m-auto size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {done && !busy && (
        <Icon name="check" className="absolute inset-0 m-auto size-5 animate-tick" />
      )}
    </button>
  )
}
