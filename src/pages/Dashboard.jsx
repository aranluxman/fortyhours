import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Plus, Sparkles, FileText, ArrowRight, PartyPopper, Building2, CalendarCheck } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useActivities } from '../lib/activities'
import { formatHours, hoursLeft, plural, GOAL_HOURS } from '../lib/hours'
import { usePageTitle } from '../lib/usePageTitle'
import ProgressRing from '../components/ProgressRing'
import ActivityRow from '../components/ActivityRow'
import Spinner from '../components/Spinner'

export default function Dashboard() {
  const { profile } = useAuth()
  const { activities, loading, total } = useActivities()
  const firstName = (profile?.full_name || '').split(' ')[0]
  const remaining = hoursLeft(total)
  const pct = Math.min(100, Math.round((total / GOAL_HOURS) * 100))
  const done = total >= GOAL_HOURS
  const orgs = new Set(activities.map((a) => a.organization.toLowerCase())).size

  usePageTitle('Progress')
  if (loading) return <div className="flex justify-center py-24 text-muted"><Spinner /></div>

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">{greeting()}{firstName ? `, ${firstName}` : ''}</p>
        <h1 className="mt-1 text-[2rem] font-bold sm:text-[2.5rem]">
          {done ? 'You did it. 40 hours complete.' : activities.length === 0 ? 'Let’s get your 40 hours.' : statusLine(pct)}
        </h1>
      </div>

      <section className="card grid items-center gap-8 p-6 sm:p-8 md:grid-cols-[auto_1fr] md:gap-12">
        <div className="mx-auto">
          <ProgressRing hours={total} className="w-[208px] sm:w-[248px]">
            <span className="num text-[3rem] font-bold leading-none tracking-[-0.04em] sm:text-[3.5rem]">{formatHours(total)}</span>
            <span className="mt-1.5 text-[0.9375rem] text-muted">of {GOAL_HOURS} hours</span>
          </ProgressRing>
        </div>

        <div>
          <div className="grid grid-cols-3 gap-3">
            <Stat label={done ? 'Extra hours' : 'To go'} value={done ? formatHours(Math.round((total - GOAL_HOURS) * 100) / 100) : formatHours(remaining)} unit="h" accent />
            <Stat label="Activities" value={activities.length} icon={CalendarCheck} />
            <Stat label="Places" value={orgs} icon={Building2} />
          </div>

          {done ? (
            <div className="mt-6 flex items-start gap-3 rounded-2xl bg-accent-soft p-4 text-accent">
              <PartyPopper className="mt-0.5 size-5 shrink-0" />
              <div className="text-[0.9375rem]">
                <p className="font-semibold">Diploma requirement met.</p>
                <p className="mt-0.5 text-accent/80">Send your summary to guidance so it’s on file.</p>
              </div>
            </div>
          ) : (
            <p className="mt-6 text-[0.9375rem] text-ink-soft">
              {activities.length === 0
                ? 'Log your first shift to start the ring. Not sure where to volunteer? Discover finds ideas near you.'
                : <>About <strong className="num">{plural(Math.ceil(remaining / 3), 'more shift')}</strong> of 3 hours gets you there.</>}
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
      </section>

      {activities.length > 0 && (
        <section>
          <div className="mb-2.5 flex items-baseline justify-between px-1">
            <h2 className="eyebrow">Recent</h2>
            <Link to="/activities" className="inline-flex items-center gap-1 text-[0.875rem] font-semibold text-accent hover:underline">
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

function Stat({ label, value, unit, accent, icon: Icon }) {
  return (
    <motion.div layout className={`rounded-2xl p-3.5 sm:p-4 ${accent ? 'bg-ink text-white' : 'bg-paper'}`}>
      <div className={`flex items-center gap-1.5 text-[0.75rem] font-semibold ${accent ? 'text-white/65' : 'text-muted'}`}>
        {Icon && <Icon className="size-3.5" />}{label}
      </div>
      <p className="num mt-1 text-[1.625rem] font-bold leading-none tracking-[-0.02em]">
        {value}{unit && <span className={`ml-0.5 text-[0.9375rem] font-semibold ${accent ? 'text-white/65' : 'text-muted'}`}>{unit}</span>}
      </p>
    </motion.div>
  )
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-CA', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Toronto' }).format(new Date()))
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

function statusLine(pct) {
  if (pct < 25) return `${pct}% there. Great start.`
  if (pct < 50) return `${pct}% there. Keep going.`
  if (pct < 75) return `${pct}% there. Past halfway.`
  return `${pct}% there. Almost done.`
}
