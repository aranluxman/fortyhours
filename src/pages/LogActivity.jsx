import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import { ArrowLeft, Building2, CalendarDays, Clock, UserRound, Mail, Trash2 } from 'lucide-react'
import { useActivities } from '../lib/activities'
import { crossedMark, formatHours, hoursLeft, plural, todayInToronto, GOAL_HOURS } from '../lib/hours'
import { usePageTitle } from '../lib/usePageTitle'
import { useToast } from '../components/Toast'
import ConfirmDelete from '../components/ConfirmDelete'
import ErrorCard from '../components/ErrorCard'
import { FormSkeleton } from '../components/Skeleton'
import Spinner from '../components/Spinner'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const QUICK_HOURS = [[1, 2, 3, 4, 6, 8], [0.5, 1.5, 2.5, 3.5]]

const FIELD_ORDER = ['organization', 'activity_date', 'hours', 'supervisor_email']

const empty = {
  organization: '',
  activity_date: '',
  hours: '',
  description: '',
  supervisor_name: '',
  supervisor_email: '',
}

export default function LogActivity() {
  const { id } = useParams()
  const { activities, loading, error, reload } = useActivities()
  const existing = id ? activities.find((a) => a.id === id) : null
  usePageTitle(!id ? 'Log hours' : loading || existing ? 'Edit activity' : 'Activity not found')

  if (id && loading) return <div className="mx-auto max-w-xl pt-20"><FormSkeleton fields={5} /></div>
  if (id && !existing && error) return <ErrorCard text={error} onRetry={reload} />
  if (id && !existing) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold">Activity not found</h1>
        <p className="mt-2 text-muted">It may have been deleted.</p>
        <Link to="/activities" className="btn btn-quiet mt-6">Back to activities</Link>
      </div>
    )
  }
  // key resets the form when switching between edit targets
  return <ActivityForm key={id ?? 'new'} existing={existing} />
}

function ActivityForm({ existing }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const toast = useToast()
  const { activities, save, remove } = useActivities()
  const [confirming, setConfirming] = useState(false)
  const [values, setValues] = useState(() =>
    existing
      ? {
          organization: existing.organization,
          activity_date: existing.activity_date,
          hours: String(Number(existing.hours)),
          description: existing.description,
          supervisor_name: existing.supervisor_name,
          supervisor_email: existing.supervisor_email,
        }
      : { ...empty, activity_date: todayInToronto(), organization: (params.get('org') ?? '').slice(0, 160) },
  )
  const [touched, setTouched] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')
  const today = todayInToronto()

  const pastOrgs = useMemo(() => [...new Set(activities.map((a) => a.organization))].slice(0, 20), [activities])

  const errors = useMemo(() => {
    const e = {}
    const h = Number(values.hours)
    if (!values.organization.trim()) e.organization = 'Add the organization you volunteered with.'
    if (!values.activity_date) e.activity_date = 'Pick the date.'
    else if (values.activity_date > today) e.activity_date = 'The date can’t be in the future.'
    if (values.hours === '' || Number.isNaN(h)) e.hours = 'Enter how many hours.'
    else if (h <= 0) e.hours = 'Hours must be more than 0.'
    else if (h > 24) e.hours = 'One day can’t be more than 24 hours. Log separate days separately.'
    else if (!/^\d*(\.\d{1,2})?$/.test(String(values.hours).trim())) e.hours = 'Use at most two decimals, like 2.5 or 1.25.'
    if (values.supervisor_email && !EMAIL_RE.test(values.supervisor_email.trim()))
      e.supervisor_email = 'That email doesn’t look right.'
    return e
  }, [values, today])

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }))
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }))
  const show = (k) => touched[k] && errors[k]

  async function onSubmit(e) {
    e.preventDefault()
    setTouched({ organization: true, activity_date: true, hours: true, supervisor_email: true })
    setServerError('')
    const firstBad = FIELD_ORDER.find((k) => errors[k])
    if (firstBad) return document.getElementById(firstBad)?.focus()
    setSaving(true)
    try {
      const payload = {
        organization: values.organization.trim(),
        activity_date: values.activity_date,
        hours: Number(values.hours),
        description: values.description.trim(),
        supervisor_name: values.supervisor_name.trim(),
        supervisor_email: values.supervisor_email.trim(),
      }
      const { activity, milestone, before, after } = await save(payload, existing?.id)
      const mark = crossedMark(before, after)
      const undo = existing ? null : {
        label: 'Undo',
        onClick: () => remove(activity.id).then(() => toast('Removed. Nothing was logged.'), (err) => toast(err.message, 'error')),
      }
      toast(
        mark === GOAL_HOURS ? `40 hours done!${milestone?.sent ? ' We emailed you your summary.' : ''}`
          : mark ? `${formatHours(after)} hours down, ${formatHours(hoursLeft(after))} to go`
            : existing ? 'Changes saved' : `Logged ${formatHours(payload.hours)} h at ${payload.organization}`,
        'success', undo,
      )
      // Reaching 40 always goes to the ring, even from an edit.
      navigate(existing && mark !== GOAL_HOURS ? '/activities' : '/')
    } catch (err) {
      setServerError(err.message)
      setSaving(false)
    }
  }

  // Leave first: the row disappears from the list right away, so staying here
  // would flash "Activity not found". A failure puts the row back and says so.
  function onDelete() {
    navigate('/activities')
    remove(existing.id).then(() => toast('Activity deleted'), (err) => toast(err.message, 'error'))
  }

  return (
    <div className="mx-auto max-w-xl">
      <button onClick={() => navigate(-1)} className="btn btn-ghost btn-sm -ml-3 mb-2"><ArrowLeft className="size-4" /> Back</button>
      <h1 className="page-title">{existing ? 'Edit activity' : 'Log hours'}</h1>
      <p className="mt-1 text-muted">
        {existing ? 'Update the details below.' : 'Add a volunteer shift. It takes about 30 seconds.'}
      </p>

      <form onSubmit={onSubmit} noValidate className="card mt-6 space-y-5 p-5 sm:p-7">
        <Field id="organization" label="Organization" icon={Building2} error={show('organization')}>
          <input id="organization" className="field pl-10" list="orgs" value={values.organization} onChange={set('organization')}
            onBlur={blur('organization')} placeholder="e.g. Markham Food Bank" maxLength={160} autoComplete="organization"
            aria-invalid={!!show('organization')} aria-describedby={show('organization') ? 'organization-err' : undefined} />
          <datalist id="orgs">{pastOrgs.map((o) => <option key={o} value={o} />)}</datalist>
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="activity_date" label="Date" icon={CalendarDays} error={show('activity_date')}>
            <input id="activity_date" type="date" className="field pl-10" value={values.activity_date} max={today} min="2015-01-01"
              onChange={set('activity_date')} onBlur={blur('activity_date')}
              aria-invalid={!!show('activity_date')} aria-describedby={show('activity_date') ? 'activity_date-err' : undefined} />
          </Field>
          <Field id="hours" label="Hours" icon={Clock} error={show('hours')}>
            <input id="hours" type="number" inputMode="decimal" step="0.25" min="0.25" max="24" className="field num pl-10"
              value={values.hours} onChange={set('hours')} onBlur={blur('hours')} placeholder="0"
              aria-invalid={!!show('hours')} aria-describedby={show('hours') ? 'hours-err' : undefined} />
          </Field>
        </div>

        <div className="-mt-1 space-y-2" role="group" aria-label="Quick hours">
          {QUICK_HOURS.map((row) => (
            <div key={row[0]} className={`grid gap-1.5 sm:flex sm:gap-2 ${row.length > 4 ? 'grid-cols-6' : 'grid-cols-4'}`}>
              {row.map((h) => (
                <button key={h} type="button" className="chip num !px-0 sm:!px-4" aria-pressed={Number(values.hours) === h} aria-label={plural(h, 'hour')}
                  onClick={() => { setValues((v) => ({ ...v, hours: String(h) })); setTouched((t) => ({ ...t, hours: true })) }}>
                  {h} h
                </button>
              ))}
            </div>
          ))}
        </div>

        <div>
          <label htmlFor="description" className="label">What did you do? <span className="font-normal text-faint">(optional)</span></label>
          <textarea id="description" rows={3} className="field resize-y" value={values.description} onChange={set('description')}
            maxLength={1000} placeholder="Sorted donations and packed hampers for families." />
          <p className="mt-1 text-right text-[0.75rem] text-faint num">{values.description.length}/1000</p>
        </div>

        <fieldset className="rounded-2xl bg-paper p-4 sm:p-5">
          <legend className="float-left w-full text-[0.9375rem] font-semibold">Supervisor</legend>
          <p className="clear-both mb-4 pt-0.5 text-[0.8125rem] text-muted">Your guidance office may contact them to confirm your hours.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="supervisor_name" label="Name" icon={UserRound}>
              <input id="supervisor_name" className="field pl-10" value={values.supervisor_name} onChange={set('supervisor_name')}
                maxLength={120} placeholder="Sam Patel" autoComplete="off" />
            </Field>
            <Field id="supervisor_email" label="Email" icon={Mail} error={show('supervisor_email')}>
              <input id="supervisor_email" type="email" inputMode="email" className="field pl-10" value={values.supervisor_email}
                onChange={set('supervisor_email')} onBlur={blur('supervisor_email')} placeholder="sam@foodbank.org" autoComplete="off"
                aria-invalid={!!show('supervisor_email')} aria-describedby={show('supervisor_email') ? 'supervisor_email-err' : undefined} />
            </Field>
          </div>
        </fieldset>

        {serverError && <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[0.875rem] text-danger">{serverError}</p>}

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => navigate(-1)} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={saving} aria-busy={saving} className="btn btn-accent sm:min-w-40">
            {saving ? <><Spinner /> Saving…</> : existing ? 'Save changes' : 'Log hours'}
          </button>
        </div>
      </form>

      {existing && (
        <div className="mt-6 text-center">
          <AnimatePresence initial={false} mode="popLayout">
            {confirming
              ? <ConfirmDelete key="confirm" onCancel={() => setConfirming(false)} onConfirm={onDelete} />
              : (
                <button key="ask" type="button" onClick={() => setConfirming(true)} className="btn btn-ghost btn-sm !text-danger">
                  <Trash2 className="size-4" /> Delete activity
                </button>
              )}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

/** Labelled input. Errors sit under it and are linked with aria-describedby. */
function Field({ id, label, icon: Icon, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-faint" />}
        {children}
      </div>
      {error && <p id={`${id}-err`} className="mt-1.5 text-[0.8125rem] text-danger">{error}</p>}
    </div>
  )
}
