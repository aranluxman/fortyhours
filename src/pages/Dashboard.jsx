import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Sparkles, FileText, ArrowRight, PartyPopper, Building2, CalendarCheck, HeartHandshake, Leaf, BookOpen, TrendingUp } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useActivities } from '../lib/activities'
import { crossedMark, formatHours, hoursLeft, orgKey, plural, GOAL_HOURS } from '../lib/hours'
import { paceMessage } from '../lib/pace'
import { usePageTitle } from '../lib/usePageTitle'
import PageHeader from '../components/PageHeader'
import ProgressRing from '../components/ProgressRing'
import ActivityRow from '../components/ActivityRow'
import Confetti from '../components/Confetti'
import ErrorCard from '../components/ErrorCard'
import { DashboardSkeleton } from '../components/Skeleton'

export default function Dashboard() {
  const { profile, profileLoading } = useAuth()
  const { activities, loading, error, reload, total, lastSave } = useActivities()
  // Arriving right after a save: grow the ring from the old total, and celebrate a new mark.
  const [justSaved] = useState(() => (lastSave && Date.now() - lastSave.at < 4000 ? lastSave : null))
  usePageTitle('Progress')

  if (loading || profileLoading) return <DashboardSkeleton />
  if (error && activities.length === 0) return <ErrorCard text={error} onRetry={reload} />

  const firstName = (profile?.full_name || '').trim().split(' ')[0]
  const remaining = hoursLeft(total)
  const done = total >= GOAL_HOURS
  const empty = activities.length === 0
  const mark = justSaved ? crossedMark(justSaved.before, justSaved.after) : 0
  const pace = paceMessage(activities)
  const shifts = Math.ceil(remaining / 3)

  return (
    <div>
      <PageHeader eyebrow={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        title={done ? 'You did it. 40 hours complete.' : empty ? 'Let’s get your 40 hours.' : statusLine(total)}>
        {pace && <p className="flex items-start gap-1.5"><TrendingUp className="mt-0.5 size-4.5 shrink-0 text-accent" />{pace}</p>}
      </PageHeader>

      <section className="card mt-6 grid items-center gap-8 p-6 sm:p-8 md:grid-cols-[auto_1fr] md:gap-12">
        <div className="relative mx-auto">
          <ProgressRing hours={total} from={justSaved?.before} pulse={mark > 0} className="w-[208px] sm:w-[248px]">
            <span className="num text-[3rem] font-bold leading-none tracking-[-0.04em] sm:text-[3.5rem]">{formatHours(total)}</span>
            <span className="mt-1.5 text-muted">of {GOAL_HOURS} hours</span>
          </ProgressRing>
          {mark === GOAL_HOURS && <Confetti />}
        </div>

        {empty ? <FirstSteps /> : (
          <div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <Stat label={done ? 'Extra hours' : 'To go'} value={formatHours(done ? Math.round((total - GOAL_HOURS) * 100) / 100 : remaining)} unit="h" accent />
              <Stat label="Activities" value={activities.length} icon={CalendarCheck} />
              <Stat label="Places" value={new Set(activities.map((a) => orgKey(a.organization))).size} icon={Building2} />
            </div>

            {done ? (
              <div className="mt-6 flex items-start gap-3 rounded-2xl bg-accent-soft p-4">
                <PartyPopper className="mt-0.5 size-5 shrink-0 text-accent" />
                <div>
                  <p className="font-semibold text-accent">Diploma requirement met.</p>
                  <p className="mt-0.5 text-ink-soft">Send your summary to guidance so it’s on file.</p>
                </div>
              </div>
            ) : (
              <p className="mt-6 text-ink-soft">
                About <strong className="num">{plural(shifts, 'more shift')}</strong> of 3 hours gets you there.
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {done ? (
                <Link to="/report" className="btn btn-accent"><FileText className="size-4" /> Send my summary</Link>
              ) : (
                <Link to="/log" className="btn btn-accent"><Plus className="size-4" /> Log hours</Link>
              )}
              <Link to="/discover" className="btn btn-quiet"><Sparkles className="size-4" /> Find opportunities</Link>
            </div>
          </div>
        )}
      </section>

      {!empty && (
        <section className="mt-8">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <h2 className="eyebrow">Recent</h2>
            <Link to="/activities" className="-my-2 inline-flex items-center gap-1 rounded-lg py-2 text-[0.875rem] font-semibold text-accent hover:underline">
              See all <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <ul className="card divide-y divide-line">
            {activities.slice(0, 3).map((a) => <ActivityRow key={a.id} activity={a} compact />)}
          </ul>
        </section>
      )}
    </div>
  )
}

function FirstSteps() {
  return (
    <div className="text-center md:text-left">
      <div aria-hidden="true" className="relative mx-auto h-24 w-44 md:mx-0">
        <span className="absolute left-0 top-5 flex size-15 -rotate-8 items-center justify-center rounded-2xl bg-amber-soft text-amber"><BookOpen className="size-6.5" /></span>
        <span className="absolute right-0 top-5 flex size-15 rotate-8 items-center justify-center rounded-2xl bg-paper text-ink-soft"><Leaf className="size-6.5" /></span>
        <span className="absolute left-1/2 top-0 flex size-20 -translate-x-1/2 items-center justify-center rounded-3xl bg-accent-soft text-accent ring-4 ring-surface"><HeartHandshake className="size-9" /></span>
      </div>
      <p className="mt-4 max-w-md text-[1rem] text-ink-soft">
        Log your first shift to start the ring. Not sure where to volunteer? Discover finds ideas near you.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
        <Link to="/log" className="btn btn-accent"><Plus className="size-4" /> Log first hours</Link>
        <Link to="/discover" className="btn btn-quiet"><Sparkles className="size-4" /> Find ideas</Link>
      </div>
    </div>
  )
}

function Stat({ label, value, unit, accent, icon: Icon }) {
  return (
    <div className={`rounded-2xl p-3 sm:p-4 ${accent ? 'bg-ink text-white' : 'bg-paper'}`}>
      <p className={`flex items-center gap-1.5 text-[0.75rem] font-semibold ${accent ? 'text-white/70' : 'text-muted'}`}>
        {Icon && <Icon className="hidden size-3.5 sm:block" />}{label}
      </p>
      <p className="num mt-1.5 text-[1.625rem] font-bold leading-none tracking-[-0.02em]">
        {value}{unit && <span className={`ml-0.5 text-[0.9375rem] font-semibold ${accent ? 'text-white/70' : 'text-muted'}`}>{unit}</span>}
      </p>
    </div>
  )
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-CA', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Toronto' }).format(new Date()))
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

function statusLine(total) {
  const share = total / GOAL_HOURS
  const pct = Math.min(99, Math.round(share * 100)) // never "100%" before it's true
  if (share < 0.25) return `${pct}% there. Great start.`
  if (share < 0.5) return `${pct}% there. Keep going.`
  if (share === 0.5) return 'Halfway there.'
  if (share < 0.75) return `${pct}% there. Past halfway.`
  return `${pct}% there. Almost done.`
}
