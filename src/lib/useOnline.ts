import { onlineManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

// TanStack Query assumes it's online until something changes, so tell it if the app
// starts offline. Then requests wait for the connection instead of failing.
onlineManager.setOnline(navigator.onLine)

const subscribe = (listener: () => void) => onlineManager.subscribe(listener)

export function useOnline() {
  return useSyncExternalStore(subscribe, () => onlineManager.isOnline())
}
