import { useState } from 'react'
import { supabase } from '../lib/supabase'

export function Settings({ email }: { email?: string }) {
  const [error, setError] = useState<string | null>(null)

  async function signOut() {
    setError(null)
    // "local" keeps your other devices signed in.
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) setError(error.message)
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Settings</h1>
      {email && <p className="text-neutral-400">Signed in as {email}</p>}
      <button
        type="button"
        onClick={signOut}
        className="rounded-lg border border-neutral-700 px-4 py-2 hover:bg-neutral-900"
      >
        Sign out
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-400">
          Couldn't sign out: {error}
        </p>
      )}
    </section>
  )
}
