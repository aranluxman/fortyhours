import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { DEMO_PROFILE, DEMO_USER } from './demo'

const AuthContext = createContext(null)
const DEMO_KEY = 'fh-demo' // kept for this tab only, so a refresh stays in the demo
const NOT_LOADED = { userId: null, profile: null, error: '' }

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [loaded, setLoaded] = useState(NOT_LOADED) // the profile, and whose it is
  const [demoOn, setDemoOn] = useState(() => sessionStorage.getItem(DEMO_KEY) === '1')
  const [demoProfile, setDemoProfile] = useState(DEMO_PROFILE)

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

  const user = session?.user ?? null
  const userId = user?.id
  const metaName = user?.user_metadata?.full_name ?? ''

  // Make sure every signed-in user has a FortyHours profile row.
  const loadProfile = useCallback(async () => {
    if (!userId) return
    const read = () => supabase.from('fh_profiles').select('*').eq('id', userId).maybeSingle()
    let { data, error } = await read()
    if (!error && !data) {
      await supabase
        .from('fh_profiles')
        .upsert({ id: userId, full_name: metaName }, { onConflict: 'id', ignoreDuplicates: true })
      ;({ data, error } = await read())
    }
    setLoaded((prev) => ({
      userId,
      // A failed refresh keeps the profile we already have.
      profile: data ?? (prev.userId === userId ? prev.profile : null),
      error: error || !data ? 'Couldn’t load your details. Check your connection, then try again.' : '',
    }))
  }, [userId, metaName])

  useEffect(() => { loadProfile() }, [loadProfile])

  const mine = loaded.userId === userId ? loaded : NOT_LOADED

  const updateProfile = useCallback(async (values) => {
    const { data, error } = await supabase.from('fh_profiles').update(values).eq('id', userId).select('*').single()
    if (error) throw new Error('Couldn’t save your details. Check your connection, then try again.')
    setLoaded({ userId, profile: data, error: '' })
    return data
  }, [userId])

  const startDemo = useCallback(() => {
    sessionStorage.setItem(DEMO_KEY, '1')
    setDemoProfile(DEMO_PROFILE)
    setDemoOn(true)
  }, [])
  const exitDemo = useCallback(() => {
    sessionStorage.removeItem(DEMO_KEY)
    setDemoOn(false)
  }, [])

  // A real session always wins over the demo.
  const demo = demoOn && session === null

  const demoValue = useMemo(() => ({
    demo: true,
    session: null,
    user: DEMO_USER,
    loading: false,
    profile: demoProfile,
    profileLoading: false,
    profileError: '',
    updateProfile: async (values) => {
      const next = { ...demoProfile, ...values }
      setDemoProfile(next)
      return next
    },
    reloadProfile: async () => {},
    signOut: exitDemo,
    startDemo,
    exitDemo,
  }), [demoProfile, startDemo, exitDemo])

  const realValue = useMemo(
    () => ({
      demo: false,
      startDemo,
      exitDemo,
      session,
      user,
      loading: session === undefined,
      profile: mine.profile,
      profileLoading: Boolean(userId) && loaded.userId !== userId,
      profileError: mine.profile ? '' : mine.error,
      updateProfile,
      reloadProfile: loadProfile,
      signOut: () => supabase.auth.signOut(),
    }),
    [session, user, userId, loaded.userId, mine, updateProfile, loadProfile, startDemo, exitDemo],
  )

  return <AuthContext.Provider value={demo ? demoValue : realValue}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
