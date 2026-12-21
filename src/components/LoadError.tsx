import { useState } from 'react'
import { Button } from './Button'

type Props = { message: string; onRetry: () => Promise<unknown> }

export function LoadError({ message, onRetry }: Props) {
  const [busy, setBusy] = useState(false)

  async function retry() {
    setBusy(true)
    await onRetry()
    setBusy(false)
  }

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-rose p-5 text-sm motion-safe:animate-enter"
    >
      <p>{message}</p>
      <Button busy={busy} onClick={retry}>
        Try again
      </Button>
    </div>
  )
}
