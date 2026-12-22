import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, callFunction } from './supabase'
import { useAuth } from './auth'
import { createDemoSource } from './demo'
import { totalHours, GOAL_HOURS } from './hours'

const ActivitiesContext = createContext(null)
const FIELDS = 'id, organization, activity_date, hours, description, supervisor_name, supervisor_email, created_at, updated_at'

/** Where activities live. Demo mode swaps in createDemoSource() (see demo.js). */
const supabaseSource = {
  list: async () => {
    const { data, error } = await supabase
      .from('fh_activities')
      .select(FIELDS)
      .order('activity_date', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) throw new Error('Couldn’t load your activities. Check your connection, then try again.')
    return data
  },
  save: async (values, id) => {
    const query = id
      ? supabase.from('fh_activities').update(values).eq('id', id)
      : supabase.from('fh_activities').insert(values)
    const { data, error } = await query.select(FIELDS).single()
    if (error) throw new Error(friendlyDbError(error))
    return data
  },
  remove: async (id) => {
    const { error } = await supabase.from('fh_activities').delete().eq('id', id)
    if (error) throw new Error('Couldn’t delete that activity. Check your connection, then try again.')
  },
  // The server re-counts the hours itself and only ever sends the congrats email once.
  milestone: () => callFunction('fh-summary', { action: 'milestone' }),
}

const byNewest = (a, b) => b.activity_date.localeCompare(a.activity_date) || b.created_at.localeCompare(a.created_at)

/** Mount with key={user.id} so one student's list never carries over to another. */
export function ActivitiesProvider({ children }) {
  const { demo, reloadProfile } = useAuth()
  const [source] = useState(() => (demo ? createDemoSource() : supabaseSource))
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Totals around the latest save, so the ring can grow from the old value.
  const [lastSave, setLastSave] = useState(null)
  // Always the latest list, so a late action (like Undo in a toast) never works from a stale copy.
  const latest = useRef([])
  const loadedOnce = useRef(false)

  const commit = useCallback((next) => {
    latest.current = next
    setActivities(next)
  }, [])

  const load = useCallback(async () => {
    try {
      const rows = await source.list()
      loadedOnce.current = true
      setError('')
      commit([...rows].sort(byNewest))
    } catch (e) {
      setError(e.message)
    }
    setLoading(false)
  }, [commit, source])

  useEffect(() => { load() }, [load])

  // Show the skeleton again only if nothing has loaded yet. Later refreshes are silent.
  const reload = useCallback(() => {
    if (!loadedOnce.current) setLoading(true)
    return load()
  }, [load])

  const checkMilestone = useCallback(async (total) => {
    if (total < GOAL_HOURS) return null
    try {
      const res = await source.milestone()
      if (res?.sent) reloadProfile()
      return res
    } catch {
      return null
    }
  }, [reloadProfile, source])

  const save = useCallback(async (values, id) => {
    const data = await source.save(values, id)
    const before = totalHours(latest.current)
    const next = [data, ...latest.current.filter((a) => a.id !== data.id)].sort(byNewest)
    const after = totalHours(next)
    commit(next)
    const milestone = await checkMilestone(after)
    setLastSave({ before, after, at: Date.now() })
    return { activity: data, milestone, before, after }
  }, [commit, checkMilestone, source])

  const remove = useCallback(async (id) => {
    const gone = latest.current.find((a) => a.id === id)
    commit(latest.current.filter((a) => a.id !== id)) // optimistic
    try {
      await source.remove(id)
    } catch (e) {
      if (gone) commit([...latest.current, gone].sort(byNewest))
      throw e
    }
  }, [commit, source])

  const value = useMemo(() => ({
    activities, loading, error, reload, save, remove, lastSave, total: totalHours(activities),
  }), [activities, loading, error, reload, save, remove, lastSave])

  return <ActivitiesContext.Provider value={value}>{children}</ActivitiesContext.Provider>
}

export function useActivities() {
  const ctx = useContext(ActivitiesContext)
  if (!ctx) throw new Error('useActivities must be used inside ActivitiesProvider')
  return ctx
}

function friendlyDbError(error) {
  const m = (error.message || '').toLowerCase()
  if (m.includes('future')) return 'The date can’t be in the future.'
  if (m.includes('hours')) return 'Hours must be more than 0 and no more than 24 for one day.'
  if (m.includes('supervisor_email')) return 'That supervisor email doesn’t look right.'
  if (m.includes('organization')) return 'Add the organization name.'
  if (m.includes('failed to fetch')) return 'Can’t reach the server. Check your connection, then try again.'
  return 'Couldn’t save that. Check the details and try again.'
}
