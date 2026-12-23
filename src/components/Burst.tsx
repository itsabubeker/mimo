import { useEffect, useRef } from 'react'

type Props = {
  /** Called when the animation ends, so the parent can remove it. */
  onDone: () => void
}

/**
 * Confetti that bursts once from the middle of its parent, which must be positioned.
 * Mount it with a new key to play it again. The player and the animation load on the
 * first burst, so they don't slow down the first page load. Skipped when the device
 * asks for less motion.
 */
export function Burst({ onDone }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  // The latest onDone, without restarting the animation when it changes.
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      done.current()
      return
    }
    let stopped = false
    let destroy = () => {}

    Promise.all([
      import('lottie-web/build/player/lottie_light'),
      import('../assets/redeem-burst.json'),
    ])
      .then(([{ default: lottie }, { default: data }]) => {
        if (stopped || !ref.current) return
        const animation = lottie.loadAnimation({
          container: ref.current,
          renderer: 'svg',
          loop: false,
          autoplay: true,
          // The player writes into the data, so each burst gets its own copy.
          animationData: structuredClone(data),
        })
        animation.addEventListener('complete', () => done.current())
        destroy = () => animation.destroy()
      })
      // Only decoration, so a failed load just skips it.
      .catch(() => done.current())

    return () => {
      stopped = true
      destroy()
    }
  }, [])

  return (
    <span
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-1/2 z-10 size-48 -translate-1/2"
    />
  )
}
