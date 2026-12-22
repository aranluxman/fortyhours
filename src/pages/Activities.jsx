import { Link } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import { Plus, ListChecks } from 'lucide-react'
import { useActivities } from '../lib/activities'
import { formatHours, plural } from '../lib/hours'
import { usePageTitle } from '../lib/usePageTitle'
import { useToast } from '../components/Toast'
import ActivityRow from '../components/ActivityRow'
import { Bone, RowsSkeleton } from '../components/Skeleton'

export default function Activities() {
  const { activities, loading, error, remove, total, reload } = useActivities()
  const toast = useToast()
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

  // Group by school year (Sept–Aug) so it reads like a transcript
  const groups = []
  for (const a of activities) {
    const [y, m] = a.activity_date.split('-').map(Number)
    const start = m >= 9 ? y : y - 1
    const label = `${start}–${String(start + 1).slice(2)} school year`
    let g = groups.find((x) => x.label === label)
    if (!g) groups.push((g = { label, items: [], hours: 0 }))
    g.items.push(a)
    g.hours += Number(a.hours)
  }

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[2rem] font-bold">Activities</h1>
          {loading ? (
            <Bone className="mt-2 h-4 w-48" />
          ) : !error && (
            <p className="num mt-1 text-muted">{plural(activities.length, 'activity', 'activities')} · {plural(total, 'hour')} total</p>
          )}
        </div>
        <Link to="/log" className="btn btn-accent btn-sm hidden sm:inline-flex"><Plus className="size-4" /> Log hours</Link>
      </div>

      {loading ? (
        <div className="mt-6" role="status" aria-label="Loading your activities"><RowsSkeleton /></div>
      ) : error ? (
        <div className="card mt-6 p-6 text-center">
          <p className="text-danger">{error}</p>
          <button onClick={reload} className="btn btn-quiet btn-sm mt-4">Try again</button>
        </div>
      ) : activities.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center px-6 py-14 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent"><ListChecks className="size-7" /></div>
          <h2 className="mt-4 text-[1.25rem] font-bold">Nothing logged yet</h2>
          <p className="mt-1 max-w-sm text-muted">Every shift counts, even an hour of helping at a school event.</p>
          <Link to="/log" className="btn btn-accent mt-6"><Plus className="size-4" /> Log your first hours</Link>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {groups.map((g) => (
            <section key={g.label}>
              <div className="mb-2.5 flex items-baseline justify-between px-1">
                <h2 className="eyebrow">{g.label}</h2>
                <span className="num text-[0.8125rem] font-medium text-muted">{formatHours(Math.round(g.hours * 100) / 100)} h</span>
              </div>
              <ul className="card divide-y divide-line">
                <AnimatePresence initial={false}>
                  {g.items.map((a) => <ActivityRow key={a.id} activity={a} onDelete={onDelete} />)}
                </AnimatePresence>
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
