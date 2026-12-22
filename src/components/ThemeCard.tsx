import type { CSSProperties } from 'react'
import { THEMES, useTheme } from '../lib/theme'

export function ThemeCard() {
  const [theme, setTheme] = useTheme()

  return (
    <section aria-labelledby="theme-heading" className="space-y-3 rounded-3xl border border-line bg-card p-5 text-sm">
      <h2 id="theme-heading" className="text-lg font-medium">
        Theme
      </h2>
      <div
        role="group"
        aria-labelledby="theme-heading"
        className="relative grid grid-cols-3 rounded-full bg-mist p-1"
        style={{ '--picked': THEMES.indexOf(theme) } as CSSProperties}
      >
        {/* Slides to the picked theme. */}
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] translate-x-[calc(var(--picked)*100%)] rounded-full bg-ink duration-250 ease-out motion-safe:transition-transform"
        />
        {THEMES.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setTheme(option)}
            aria-pressed={theme === option}
            className={`btn h-9 px-2 capitalize ${theme === option ? 'text-on-ink' : 'text-muted hover:text-ink'}`}
          >
            {option}
          </button>
        ))}
      </div>
      <p className="text-muted">System matches your device. Saved on this device only.</p>
    </section>
  )
}
