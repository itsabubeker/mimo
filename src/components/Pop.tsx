import { useState } from 'react'

/** A number that gives a small bounce when it changes, but not when it first appears. */
export function Pop({ value }: { value: number }) {
  const [last, setLast] = useState({ value, changes: 0 })
  if (last.value !== value) setLast({ value, changes: last.changes + 1 })

  return (
    // A new key restarts the animation.
    <span
      key={last.changes}
      className={`inline-block ${last.changes > 0 ? 'motion-safe:animate-pop' : ''}`}
    >
      {value}
    </span>
  )
}
