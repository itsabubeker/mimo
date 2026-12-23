import { useEffect, useState } from 'react'
import fox from '../assets/fox.svg'
import { Button } from '../components/Button'
import { supabase } from '../lib/supabase'

export function Login({ redirectError }: { redirectError: string | null }) {
  const [clickError, setClickError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const error = clickError ?? redirectError

  // Going back from Google can restore this page exactly as it was left.
  useEffect(() => {
    const reset = () => setBusy(false)
    window.addEventListener('pageshow', reset)
    return () => window.removeEventListener('pageshow', reset)
  }, [])

  async function signIn() {
    setClickError(null)
    setBusy(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    // Otherwise stay busy until Google's page opens.
    if (error) {
      setClickError(error.message)
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-sm space-y-6 rounded-4xl border border-line bg-card p-6 text-center">
        <div className="fox-scene -mx-6 mb-(--fade) -mt-6 rounded-t-[calc(2rem-1px)] p-6 pb-3">
          <img src={fox} alt="" className="fox-mat mx-auto w-56" />
        </div>
        <div>
          <h1 className="text-3xl font-medium">Metanoia</h1>
          <p className="mt-1 text-sm text-muted">Earn points from habits, spend them on rewards.</p>
        </div>
        <Button busy={busy} onClick={signIn} className="w-full">
          Continue with Google
        </Button>
        {error && (
          <p role="alert" className="rounded-xl bg-rose px-3 py-2 text-sm motion-safe:animate-enter">
            Couldn't sign in: {error}
          </p>
        )}
      </div>
    </main>
  )
}
