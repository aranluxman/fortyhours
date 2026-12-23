import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && anonKey)

// The anon key is safe in the browser: Row Level Security decides what it can read.
export const supabase = isConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
    })
  : null

/** Call one of our edge functions with the signed-in user's token. */
export async function callFunction(name, body, { asBlob = false } = {}) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('You are signed out. Please sign in again.')
  let res
  try {
    res = await fetch(`${url}/functions/v1/${name}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(body ?? {}),
    })
  } catch {
    throw new Error('Can’t reach the server. Check your connection, then try again.')
  }
  if (!res.ok) {
    let message = 'Something went wrong on our side. Try again in a minute.'
    let code = ''
    try {
      const j = await res.json()
      if (j?.error) message = j.error
      code = j?.code ?? ''
    } catch { /* not JSON */ }
    throw Object.assign(new Error(message), { code, status: res.status })
  }
  return asBlob ? res.blob() : res.json()
}
