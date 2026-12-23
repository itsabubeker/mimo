import { type ReactNode, useEffect, useId, useRef } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'

type Props = {
  title: string
  /** Called by the close button and by Escape. Unmount the modal to close it. */
  onClose: () => void
  children: ReactNode
}

/** A dialog over the page, which can't be used until it closes. It opens when mounted. */
export function Modal({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    // Does nothing if it's already open, so running twice in StrictMode is fine.
    ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Escape closes the dialog by itself, then this tells the parent.
      onClose={onClose}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(42rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-3xl border border-line bg-card p-5 text-ink shadow-xl backdrop:bg-page/70 backdrop:backdrop-blur-sm motion-safe:animate-enter"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-medium">
          {title}
        </h2>
        <Button look="secondary" onClick={onClose} aria-label="Close" className="w-10 shrink-0 px-0">
          <Icon name="cross" className="size-4.5" />
        </Button>
      </div>
      {children}
    </dialog>
  )
}
