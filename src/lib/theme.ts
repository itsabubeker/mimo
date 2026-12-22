import { useState } from 'react'

// The theme picked in Settings. It's saved on each device, not in the database,
// so a phone and a PC can differ. A script in index.html applies it.

export type Theme = 'system' | 'light' | 'dark'

export const THEMES: Theme[] = ['system', 'light', 'dark']

const KEY = 'theme'

function savedTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  } catch {
    return 'system'
  }
}

function saveTheme(theme: Theme) {
  try {
    if (theme === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, theme)
  } catch {
    // Storage is blocked, so the theme lasts until the page reloads.
  }
  dispatchEvent(new Event('themechange'))
}

export function useTheme() {
  const [theme, setTheme] = useState(savedTheme)

  function pick(next: Theme) {
    setTheme(next)
    saveTheme(next)
  }

  return [theme, pick] as const
}
