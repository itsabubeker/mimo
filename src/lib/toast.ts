import { useSyncExternalStore } from 'react'

// One short message at a time, shown by Toaster. A new one replaces the last.

export type Toast = { id: number; text: string }

const SHOWN_FOR = 6000

let current: Toast | null = null
let nextId = 1
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function set(toast: Toast | null) {
  current = toast
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Shows a message above the bottom bar for a few seconds. */
export function showToast(text: string) {
  clearTimeout(timer)
  set({ id: nextId++, text })
  timer = setTimeout(() => set(null), SHOWN_FOR)
}

export function hideToast() {
  clearTimeout(timer)
  set(null)
}

export function useToast() {
  return useSyncExternalStore(subscribe, () => current)
}
