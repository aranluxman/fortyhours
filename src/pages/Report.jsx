import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Send, School, Hash, GraduationCap, UserRound, Mail, CheckCircle2, FileText } from 'lucide-react'
import { callFunction } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useActivities } from '../lib/activities'
import { formatHours, hoursLeft, missingSupervisor, plural, GOAL_HOURS } from '../lib/hours'
import { usePageTitle } from '../lib/usePageTitle'
import { useToast } from '../components/Toast'
import ErrorCard from '../components/ErrorCard'
import PageHeader from '../components/PageHeader'
import PdfPreview from '../components/PdfPreview'
import { FormSkeleton } from '../components/Skeleton'
import Spinner from '../components/Spinner'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const TONES = { error: 'bg-danger-soft text-danger', notice: 'bg-amber-soft text-amber', success: 'bg-accent-soft text-accent' }
const THIS_YEAR = new Date().getFullYear()

export default function Report() {
  const { demo, profile, profileError, reloadProfile, user } = useAuth()
  const { activities, total, loading, error, reload } = useActivities()
  usePageTitle('Report')

  return (
    <div>
      <PageHeader eyebrow="Report" icon={FileText} title="Send your summary">
        A PDF of every activity, formatted for your guidance office, with space for signatures.
      </PageHeader>

      {profileError || (error && activities.length === 0) ? (
        <ErrorCard text={profileError || error} onRetry={() => { reloadProfile(); reload() }} />
      ) : !profile || loading ? (
        <div className="mt-6 grid gap-4 md:gap-6 lg:grid-cols-[1.5fr_1fr]"><FormSkeleton fields={4} /><FormSkeleton fields={4} /></div>
      ) : (
        <div className="mt-6 grid items-start gap-4 md:gap-6 lg:grid-cols-[1.5fr_1fr]">
          <SummaryCard demo={demo} profile={profile} email={user.email} total={total} activities={activities} />
          <DetailsCard profile={profile} email={user.email} />
        </div>
      )}
    </div>
  )
}

/** What guidance needs. Each gap links straight to the place that fixes it. */
function Checklist({ profile, activities }) {
  const unsigned = activities.filter(missingSupervisor)
  const items = [
    { label: 'Your name', ok: Boolean(profile.full_name), field: 'full_name' },
    { label: 'School', ok: Boolean(profile.school), field: 'school' },
    { label: 'Student number', ok: Boolean(profile.student_number), field: 'student_number' },
    {
      label: 'All supervisors', ok: activities.length > 0 && unsigned.length === 0,
      to: activities.length === 0 ? '/log' : `/log/${unsigned[0]?.id}`,
      fix: activities.length === 0 ? 'Log hours' : `Add (${unsigned.length} missing)`,
    },
  ]
  const fixStyle = 'ml-auto shrink-0 rounded-lg px-2 py-1.5 text-[0.8125rem] font-semibold text-accent underline underline-offset-2 hover:text-accent-hover'
  return (
    <div className="mt-5">
      <h2 className="eyebrow">Ready for guidance?</h2>
      <ul className="mt-1.5">
        {items.map((i) => (
          <li key={i.label} className="flex min-h-10 items-center gap-2.5">
            {i.ok
              ? <CheckCircle2 className="size-5 shrink-0 text-accent" aria-label="Done:" />
              : <span role="img" aria-label="Missing:" className="flex size-5 shrink-0 items-center justify-center"><span className="size-2.5 rounded-full bg-[#d98a1f]" /></span>}
            <span className={i.ok ? 'text-ink-soft' : 'font-medium'}>{i.label}</span>
            {!i.ok && (i.to
              ? <Link to={i.to} className={fixStyle}>{i.fix}</Link>
              : <button type="button" className={fixStyle} aria-label={`Add ${i.label.toLowerCase()}`} onClick={() => document.getElementById(i.field)?.focus()}>Add</button>)}
          </li>
        ))}
      </ul>
    </div>
  )
}

function SummaryCard({ demo, profile, email, total, activities }) {
  const toast = useToast()
  const [busy, setBusy] = useState(null)
  const [includeGuidance, setIncludeGuidance] = useState(false)
  const [message, setMessage] = useState(null)
  const done = total >= GOAL_HOURS

  async function download() {
    setBusy('pdf'); setMessage(null)
    try {
      const blob = await callFunction('fh-summary', { action: 'pdf' }, { asBlob: true })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `FortyHours-${(profile.full_name || 'summary').replace(/[^A-Za-z0-9]+/g, '-')}.pdf`
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      toast('PDF downloaded')
    } catch (e) {
      setMessage({ tone: 'error', text: e.message })
    } finally { setBusy(null) }
  }

  async function sendEmail() {
    setBusy('email'); setMessage(null)
    try {
      const res = await callFunction('fh-summary', { action: 'email', include_guidance: includeGuidance && Boolean(guidance) })
      const text = res.cc?.length ? `Sent to ${res.to} and ${res.cc[0]}.` : `Sent to ${res.to}.`
      setMessage({ tone: 'success', text })
      toast('Summary emailed')
    } catch (e) {
      // Not a failure the student can fix, so say it calmly instead of in red.
      setMessage({ tone: e.code === 'email_not_configured' ? 'notice' : 'error', text: e.message })
    } finally { setBusy(null) }
  }

  // No copy to "guidance" when it's really the student's own address.
  const guidance = profile.guidance_email && !sameEmail(profile.guidance_email, email) ? profile.guidance_email : ''

  return (
    <section className="card flex flex-col p-5 sm:p-7">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <div className={`rounded-2xl p-5 ${done ? 'bg-accent-soft' : 'bg-paper'}`}>
            <p className="eyebrow">Total hours</p>
            <p className="num mt-1 text-[2.75rem] font-bold leading-none tracking-[-0.03em]">
              <span className={done ? 'text-accent' : ''}>{formatHours(total)}</span>
              <span className="ml-1.5 text-[1.0625rem] font-medium tracking-normal text-muted">of {GOAL_HOURS}</span>
            </p>
            <p className="mt-2 text-[0.9375rem] text-ink-soft">
              {plural(activities.length, 'activity', 'activities')} · {done ? 'Requirement complete' : `${plural(hoursLeft(total), 'hour')} to go`}
            </p>
            {profile.congrats_sent_at && (
              <p className="mt-3 flex items-center gap-1.5 text-[0.8125rem] font-medium text-accent">
                <CheckCircle2 className="size-4" /> Congrats email sent {new Date(profile.congrats_sent_at).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}
              </p>
            )}
          </div>
          <Checklist profile={profile} activities={activities} />
        </div>
        <div className="hidden lg:block">
          <PdfPreview profile={profile} email={email} activities={activities} total={total} />
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2" title={demo ? 'Sign up to download your real summary' : undefined}>
        <button onClick={download} disabled={demo || !!busy} aria-busy={busy === 'pdf'} className="btn btn-quiet">
          {busy === 'pdf' ? <><Spinner /> Making PDF…</> : <><Download className="size-4" /> Download PDF</>}
        </button>
        <button onClick={sendEmail} disabled={demo || !!busy} aria-busy={busy === 'email'} className="btn btn-accent">
          {busy === 'email' ? <><Spinner /> Sending…</> : <><Send className="size-4" /> Email it to me</>}
        </button>
      </div>

      <label className={`mt-4 flex items-start gap-3 rounded-xl p-3 ${guidance ? 'cursor-pointer hover:bg-paper' : ''}`}>
        <input type="checkbox" className="mt-0.5 size-4.5 accent-[var(--color-accent)]" checked={includeGuidance && Boolean(guidance)}
          disabled={demo || !guidance} onChange={(e) => setIncludeGuidance(e.target.checked)} />
        <span className="text-[0.9375rem]">
          <span className="font-medium">Also send to my guidance counsellor</span>
          <span className="block text-[0.8125rem] text-muted">
            {guidance || (profile.guidance_email ? 'That’s your own email. Add your counsellor’s school email to turn this on.' : 'Add their email in your details to turn this on.')}
          </span>
        </span>
      </label>

      <p className="mt-2 px-3 text-[0.8125rem] text-muted">
        {demo
          ? <><Link to="/login?mode=signup" className="font-semibold text-accent underline underline-offset-2">Sign up</Link> to download your real summary.</>
          : `Goes to ${email}. When you reach 40 hours we’ll email it automatically.`}
      </p>

      {message && (
        <p role={message.tone === 'success' ? 'status' : 'alert'}
          className={`mt-4 rounded-xl px-3.5 py-2.5 text-[0.875rem] ${TONES[message.tone]}`}>
          {message.text}
        </p>
      )}
    </section>
  )
}

const toForm = (p) => ({
  full_name: p.full_name ?? '',
  school: p.school ?? '',
  student_number: p.student_number ?? '',
  graduation_year: p.graduation_year ? String(p.graduation_year) : '',
  guidance_email: p.guidance_email ?? '',
})

const sameEmail = (a, b) => Boolean(a && b) && a.trim().toLowerCase() === b.trim().toLowerCase()

function DetailsCard({ profile, email }) {
  const { updateProfile } = useAuth()
  const toast = useToast()
  const [v, setV] = useState(() => toForm(profile))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null) // { field, text }
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }))
  const dirty = Object.keys(v).some((k) => String(profile[k] ?? '') !== v[k])

  function fail(field, text) {
    setError({ field, text })
    document.getElementById(field)?.focus()
  }

  async function save(e) {
    e.preventDefault()
    setError(null)
    const gy = v.graduation_year ? Number(v.graduation_year) : null
    if (gy !== null && (!Number.isInteger(gy) || gy < 2020 || gy > 2045)) return fail('graduation_year', 'Graduation year should look like 2029.')
    if (v.guidance_email && !EMAIL_RE.test(v.guidance_email.trim())) return fail('guidance_email', 'That email doesn’t look right. Check for a typo.')
    setSaving(true)
    try {
      setV(toForm(await updateProfile({
        full_name: v.full_name.trim(),
        school: v.school.trim(),
        student_number: v.student_number.trim(),
        graduation_year: gy,
        guidance_email: v.guidance_email.trim() || null,
      })))
      toast('Details saved')
    } catch (err) {
      setError({ text: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="card p-5 sm:p-7" noValidate>
      <h2 className="text-[1.25rem] font-bold">Your details</h2>
      <p className="mt-0.5 text-[0.9375rem] text-muted">These print at the top of your PDF.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Input id="full_name" label="Full name" icon={UserRound} value={v.full_name} onChange={set('full_name')} autoComplete="name" maxLength={120} className="sm:col-span-2" />
        <Input id="school" label="School" icon={School} value={v.school} onChange={set('school')} placeholder="Bill Crothers Secondary School" maxLength={160} className="sm:col-span-2" />
        <Input id="student_number" label="Student number" icon={Hash} value={v.student_number} onChange={set('student_number')} inputMode="numeric" maxLength={32} placeholder="Optional" />
        <Input id="graduation_year" label="Graduation year" icon={GraduationCap} value={v.graduation_year} onChange={set('graduation_year')} inputMode="numeric" maxLength={4} placeholder={String(THIS_YEAR + 3)}
          error={error?.field === 'graduation_year' ? error.text : ''} />
        <Input id="guidance_email" label="Guidance counsellor email" icon={Mail} type="email" value={v.guidance_email} onChange={set('guidance_email')} placeholder="Optional" className="sm:col-span-2"
          error={error?.field === 'guidance_email' ? error.text : ''}
          hint={sameEmail(v.guidance_email, email) ? 'This is your own email. Add your counsellor’s school email instead.' : ''} />
      </div>
      {error && !error.field && <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-3.5 py-2.5 text-[0.875rem] text-danger">{error.text}</p>}
      <div className="mt-5 flex justify-end">
        <button type="submit" disabled={saving || !dirty} aria-busy={saving} className="btn btn-primary">{saving ? <><Spinner /> Saving…</> : 'Save details'}</button>
      </div>
    </form>
  )
}

function Input({ id, label, icon: Icon, className = '', hint = '', error = '', ...props }) {
  const note = error || hint
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-faint" />
        <input id={id} className="field pl-10" aria-invalid={error ? true : undefined} aria-describedby={note ? `${id}-note` : undefined} {...props} />
      </div>
      {note && <p id={`${id}-note`} role={error ? 'alert' : undefined} className={`mt-1.5 text-[0.8125rem] ${error ? 'text-danger' : 'text-amber'}`}>{note}</p>}
    </div>
  )
}
