import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, callFunction } from './supabase'
import { useAuth } from './auth'
import { totalHours, GOAL_HOURS } from './hours'

const ActivitiesContext = createContext(null)
const FIELDS = 'id, organization, activity_date, hours, description, supervisor_name, supervisor_email, created_at, updated_at'

export function ActivitiesProvider({ children }) {
  const { user, reloadProfile } = useAuth()
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!user) return
    setError('')
    const { data, error } = await supabase
      .from('fh_activities')
      .select(FIELDS)
      .order('activity_date', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) setError('Couldn’t load your activities. Check your connection and try again.')
    else setActivities(data)
    setLoading(false)
  }, [user])

  useEffect(() => { load() }, [load])

  // Ask the server to check for the 40h milestone. The server re-counts the
  // hours itself and only ever sends the congrats email once.
  const checkMilestone = useCallback(async (list) => {
    if (totalHours(list) < GOAL_HOURS) return null
    try {
      const res = await callFunction('fh-summary', { action: 'milestone' })
      if (res?.sent) reloadProfile()
      return res
    } catch {
      return null
    }
  }, [reloadProfile])

  const save = useCallback(async (values, id) => {
    const query = id
      ? supabase.from('fh_activities').update(values).eq('id', id)
      : supabase.from('fh_activities').insert(values)
    const { data, error } = await query.select(FIELDS).single()
    if (error) throw new Error(friendlyDbError(error))
    const next = id ? activities.map((a) => (a.id === id ? data : a)) : [data, ...activities]
    next.sort((a, b) => b.activity_date.localeCompare(a.activity_date) || b.created_at.localeCompare(a.created_at))
    setActivities(next)
    const milestone = await checkMilestone(next)
    return { activity: data, milestone }
  }, [activities, checkMilestone])

  const remove = useCallback(async (id) => {
    const prev = activities
    setActivities((list) => list.filter((a) => a.id !== id)) // optimistic
    const { error } = await supabase.from('fh_activities').delete().eq('id', id)
    if (error) {
      setActivities(prev)
      throw new Error('Couldn’t delete that activity. Try again.')
    }
  }, [activities])

  const value = useMemo(() => ({
    activities, loading, error, reload: load, save, remove, total: totalHours(activities),
  }), [activities, loading, error, load, save, remove])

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
  if (m.includes('failed to fetch')) return 'Can’t reach the server. Check your connection.'
  return 'Couldn’t save. Please check the details and try again.'
}
