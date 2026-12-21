import { useState } from 'react'
import { Button } from '../components/Button'
import { supabase } from '../lib/supabase'

export function Settings({ email }: { email?: string }) {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function signOut() {
    setError(null)
    setBusy(true)
    // "local" keeps your other devices signed in.
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) setError(error.message)
    setBusy(false)
  }

  return (
    <section className="space-y-6">
      <h1 className="on-pattern text-3xl">Settings</h1>
      <div className="max-w-xl space-y-4 rounded-3xl border border-line bg-white p-5 text-sm">
        {email && <p className="wrap-break-word">Signed in as {email}</p>}
        <Button busy={busy} onClick={signOut}>
          Sign out
        </Button>
        {error && (
          <p role="alert" className="rounded-xl bg-rose px-3 py-2 motion-safe:animate-enter">
            Couldn't sign out: {error}
          </p>
        )}
      </div>
    </section>
  )
}
