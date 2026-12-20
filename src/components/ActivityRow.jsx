import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Pencil, Trash2, UserRound } from 'lucide-react'
import { formatDate, formatHours } from '../lib/hours'

export default function ActivityRow({ activity, onDelete, compact = false }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const a = activity

  async function doDelete() {
    setDeleting(true)
    try { await onDelete(a.id) } catch { setDeleting(false); setConfirming(false) }
  }

  return (
    <motion.li layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.35 }} className="list-none overflow-hidden">
      <div className="flex gap-4 px-4 py-4 sm:px-5">
        <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-accent-soft py-2 text-accent">
          <span className="num text-[1.25rem] font-bold leading-none">{formatHours(a.hours)}</span>
          <span className="mt-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide">{Number(a.hours) === 1 ? 'hour' : 'hours'}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[1rem] font-semibold">{a.organization}</p>
              <p className="text-[0.8125rem] text-muted">{formatDate(a.activity_date)}</p>
            </div>
            {onDelete && !confirming && (
              <div className="-mr-2 -mt-1 flex shrink-0">
                <Link to={`/log/${a.id}`} className="btn btn-ghost btn-sm !px-2.5" aria-label={`Edit ${a.organization}`}>
                  <Pencil className="size-4" />
                </Link>
                <button onClick={() => setConfirming(true)} className="btn btn-ghost btn-sm !px-2.5 hover:!text-danger" aria-label={`Delete ${a.organization}`}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            )}
          </div>
          {!compact && a.description && <p className="mt-1.5 line-clamp-2 text-[0.9375rem] text-ink-soft">{a.description}</p>}
          {!compact && a.supervisor_name && (
            <p className="mt-1.5 flex items-center gap-1.5 text-[0.8125rem] text-muted">
              <UserRound className="size-3.5" /> {a.supervisor_name}{a.supervisor_email && <span className="truncate text-faint">· {a.supervisor_email}</span>}
            </p>
          )}
          <AnimatePresence>
            {confirming && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                transition={{ type: 'spring', bounce: 0, duration: 0.3 }} className="overflow-hidden">
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-danger-soft p-2.5 pl-3.5">
                  <span className="mr-auto text-[0.875rem] font-medium text-danger">Delete this activity? This can’t be undone.</span>
                  <button onClick={() => setConfirming(false)} className="btn btn-ghost btn-sm" disabled={deleting}>Cancel</button>
                  <button onClick={doDelete} className="btn btn-sm bg-danger text-white hover:bg-[#9a1d14]" disabled={deleting} autoFocus>
                    {deleting ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.li>
  )
}
