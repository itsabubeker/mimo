import { useState } from 'react'
import { supabase } from '../lib/supabase'

export function Login({ redirectError }: { redirectError: string | null }) {
  const [clickError, setClickError] = useState<string | null>(null)
  const error = clickError ?? redirectError

  async function signIn() {
    setClickError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setClickError(error.message)
  }

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-xs space-y-6 text-center">
        <h1 className="text-2xl font-semibold">Metanoia</h1>
        <button
          type="button"
          onClick={signIn}
          className="w-full rounded-lg bg-neutral-100 px-4 py-3 font-medium text-neutral-950 hover:bg-white"
        >
          Continue with Google
        </button>
        {error && (
          <p role="alert" className="text-sm text-red-400">
            Couldn't sign in: {error}
          </p>
        )}
      </div>
    </main>
  )
}
