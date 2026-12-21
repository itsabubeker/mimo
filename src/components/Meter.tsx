type Props = {
  value: number
  max: number
  /** Height and spacing. */
  className: string
  fillClassName: string
}

const STEPS = [1, 2, 5, 10, 15, 30, 60]
const MOST_SECTIONS = 15

/** How much each section stands for: 1 when that fits, or else a bigger round number. */
const stepFor = (max: number) =>
  STEPS.find((step) => max / step <= MOST_SECTIONS) ?? max / MOST_SECTIONS

/**
 * A progress bar split into sections, like one per block or day.
 * Decorative, so always show the numbers as text too.
 */
export function Meter({ value, max, className, fillClassName }: Props) {
  const step = stepFor(max)
  const sections = Array.from({ length: Math.ceil(max / step) }, (_, i) => {
    const start = i * step
    // The last section is shorter when the steps don't divide evenly.
    const size = Math.min(step, max - start)
    const percent = Math.min(Math.max(((value - start) / size) * 100, 0), 100)
    return { start, size, percent }
  })

  return (
    <div aria-hidden className={`flex gap-1 ${className}`}>
      {sections.map(({ start, size, percent }) => (
        <div
          key={start}
          className="min-w-0 basis-0 overflow-hidden rounded-full bg-line"
          style={{ flexGrow: size / step }}
        >
          <div
            className={`h-full duration-300 ease-out motion-safe:transition-[width] ${fillClassName}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      ))}
    </div>
  )
}
