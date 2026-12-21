import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Set when Google sends the user back with an error, or the code can't be used.
const redirectError = supabase.auth.initialize().then(({ error }) => {
  if (!error) return null
  window.history.replaceState(null, '', window.location.pathname)
  return error.message
})

/** The session is undefined while loading and null when signed out. */
export function useSession() {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void redirectError.then(setError)
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      if (event === 'SIGNED_OUT') {
        setError(null)
        queryClient.clear()
      }
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  return { session, error }
}
