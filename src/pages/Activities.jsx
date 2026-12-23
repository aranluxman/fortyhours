import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import { Plus, ListChecks, Search, SearchX } from 'lucide-react'
import { useActivities } from '../lib/activities'
import { formatHours, orgKey, plural, totalHours } from '../lib/hours'
import { usePageTitle } from '../lib/usePageTitle'
import { useToast } from '../components/Toast'
import ActivityRow from '../components/ActivityRow'
import ErrorCard from '../components/ErrorCard'
import PageHeader from '../components/PageHeader'
import { Bone, RowsSkeleton } from '../components/Skeleton'

const FILTERS_FROM = 6 // search only helps once the list is long

/** [{ key, name, hours }], most hours first. */
function byOrganization(items) {
  const orgs = new Map()
  for (const a of items) {
    const key = orgKey(a.organization)
    if (!orgs.has(key)) orgs.set(key, { key, name: a.organization, items: [] })
    orgs.get(key).items.push(a)
  }
  return [...orgs.values()].map((o) => ({ ...o, hours: totalHours(o.items) })).sort((a, b) => b.hours - a.hours)
}

/** Group by school year (Sept to Aug) so it reads like a transcript. */
function bySchoolYear(items) {
  const groups = []
  for (const a of items) {
    const [y, m] = a.activity_date.split('-').map(Number)
    const start = m >= 9 ? y : y - 1
    const label = `${start}–${String(start + 1).slice(2)} school year`
    let g = groups.find((x) => x.label === label)
    if (!g) groups.push((g = { label, items: [] }))
    g.items.push(a)
  }
  return groups
}

export default function Activities() {
  const { activities, loading, error, remove, total, reload } = useActivities()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [org, setOrg] = useState('')
  usePageTitle('Activities')

  async function onDelete(id) {
    try {
      await remove(id)
      toast('Activity deleted')
    } catch (e) {
      toast(e.message, 'error')
      throw e
    }
  }

  const orgs = byOrganization(activities)
  const activeOrg = orgs.some((o) => o.key === org) ? org : '' // its last activity may be gone
  const q = query.trim().toLowerCase()
  const filtering = Boolean(q || activeOrg)
  const shown = activities.filter((a) =>
    (!activeOrg || orgKey(a.organization) === activeOrg) &&
    (!q || [a.organization, a.description, a.supervisor_name].some((t) => t.toLowerCase().includes(q))))
  const clear = () => { setQuery(''); setOrg('') }

  return (
    <div>
      <PageHeader title="Activities"
        action={<Link to="/log" className="btn btn-accent btn-sm hidden sm:inline-flex md:hidden"><Plus className="size-4" /> Log hours</Link>}>
        {loading ? <Bone className="mt-2 h-4 w-48" /> : (!error || activities.length > 0) && (
          <p className="num" aria-live="polite">
            {filtering && 'Showing '}{plural(shown.length, 'activity', 'activities')} · {plural(filtering ? totalHours(shown) : total, 'hour')} total
          </p>
        )}
      </PageHeader>

      {loading ? (
        <div className="mt-6" role="status" aria-label="Loading your activities"><RowsSkeleton /></div>
      ) : error && activities.length === 0 ? (
        <ErrorCard text={error} onRetry={reload} />
      ) : activities.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center px-6 py-14 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent"><ListChecks className="size-7" /></div>
          <h2 className="mt-4 text-[1.25rem] font-bold">Nothing logged yet</h2>
          <p className="mt-1.5 max-w-sm text-muted">Every shift counts, even an hour of helping at a school event.</p>
          <Link to="/log" className="btn btn-accent mt-6"><Plus className="size-4" /> Log your first hours</Link>
        </div>
      ) : (
        <>
          {(activities.length >= FILTERS_FROM || filtering) && (
            <div className="mt-6 space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-faint" />
                <input type="search" aria-label="Search activities" placeholder="Search by place, task or supervisor"
                  className="field pl-10" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              {orgs.length > 1 && (
                <div role="group" aria-label="Filter by organization"
                  className="scroll-row -mx-4 -my-1 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
                  <button type="button" className="chip" aria-pressed={!activeOrg} onClick={() => setOrg('')}>All</button>
                  {orgs.map((o) => (
                    <button key={o.key} type="button" className="chip max-w-64" aria-pressed={activeOrg === o.key}
                      onClick={() => setOrg(activeOrg === o.key ? '' : o.key)}><span className="truncate">{o.name}</span></button>
                  ))}
                </div>
              )}
            </div>
          )}

          {shown.length === 0 && (
            <div className="card mt-6 flex flex-col items-center px-6 py-12 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-paper text-muted"><SearchX className="size-7" /></div>
              <p className="mt-4 font-medium">No activities match that.</p>
              <button type="button" onClick={clear} className="btn btn-quiet mt-4">Clear search</button>
            </div>
          )}

          <div className="mt-6 space-y-8">
            {bySchoolYear(shown).map((g) => (
              <section key={g.label}>
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="eyebrow">{g.label}</h2>
                  <span className="num text-[0.8125rem] font-semibold text-muted">{plural(totalHours(g.items), 'hour')}</span>
                </div>
                <ul aria-label="Hours by organization" className="mb-3 mt-2 flex flex-wrap gap-1.5 px-1">
                  {byOrganization(g.items).map((o) => (
                    <li key={o.key} className="flex max-w-full gap-1.5 rounded-full bg-ink/[0.06] px-2.5 py-1 text-[0.75rem] font-medium text-ink-soft">
                      <span className="truncate">{o.name}</span> <strong className="num shrink-0">{formatHours(o.hours)} h</strong>
                    </li>
                  ))}
                </ul>
                <ul className="card divide-y divide-line">
                  <AnimatePresence initial={false}>
                    {g.items.map((a) => <ActivityRow key={a.id} activity={a} onDelete={onDelete} />)}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
