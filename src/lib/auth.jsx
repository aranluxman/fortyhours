import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(({ data }) => alive && setSession(data.session ?? null))
    // Keep this callback synchronous: calling Supabase inside it can deadlock.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s ?? null))
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user?.id

  // Make sure every signed-in user has a FortyHours profile row.
  const loadProfile = useCallback(async () => {
    if (!userId) return setProfile(null)
    let { data, error } = await supabase.from('fh_profiles').select('*').eq('id', userId).maybeSingle()
    if (!error && !data) {
      const fullName = session?.user?.user_metadata?.full_name ?? ''
      await supabase
        .from('fh_profiles')
        .upsert({ id: userId, full_name: fullName }, { onConflict: 'id', ignoreDuplicates: true })
      ;({ data } = await supabase.from('fh_profiles').select('*').eq('id', userId).maybeSingle())
    }
    setProfile(data ?? null)
  }, [userId, session?.user?.user_metadata?.full_name])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading: session === undefined,
      profile,
      setProfile,
      reloadProfile: loadProfile,
      signOut: () => supabase.auth.signOut(),
    }),
    [session, profile, loadProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

