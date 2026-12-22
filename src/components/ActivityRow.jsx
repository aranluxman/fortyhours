import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, Pencil, Trash2, UserRound, UserRoundPlus } from 'lucide-react'
import { formatDate, formatHours, missingSupervisor } from '../lib/hours'
import ConfirmDelete from './ConfirmDelete'

/** Full row with edit and delete, or `compact`: the whole row links to the edit page. */
export default function ActivityRow({ activity: a, onDelete, compact = false }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function doDelete() {
    setDeleting(true)
    try { await onDelete(a.id) } catch { setDeleting(false); setConfirming(false) }
  }

  const badge = (
    <span className="flex w-14 shrink-0 flex-col items-center justify-center self-start rounded-2xl bg-accent-soft py-2.5 text-accent">
      <span className="num text-[1.25rem] font-bold leading-none">{formatHours(a.hours)}</span>
      <span className="mt-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide">{Number(a.hours) === 1 ? 'hour' : 'hours'}</span>
    </span>
  )
  const noSupervisor = missingSupervisor(a) && (
    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-soft px-2.5 py-1 text-[0.75rem] font-semibold text-amber">
      <UserRoundPlus className="size-3.5" /> No supervisor added
    </span>
  )
  const title = (
    <>
      <span className="block truncate text-[1rem] font-semibold">{a.organization}</span>
      <span className="block text-[0.8125rem] text-muted">{formatDate(a.activity_date)}</span>
    </>
  )

  if (compact) {
    return (
      <li className="list-none">
        <Link to={`/log/${a.id}`} className="row-link flex items-center gap-4 px-4 py-4 sm:px-5">
          {badge}
          <span className="min-w-0 flex-1">{title}{noSupervisor}</span>
          <ChevronRight className="size-4.5 shrink-0 text-faint" />
          <span className="sr-only">Edit this activity</span>
        </Link>
      </li>
    )
  }

  return (
    <motion.li layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.28 }} className="list-none overflow-hidden">
      <div className="flex gap-4 px-4 py-4 sm:px-5">
        {badge}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">{title}</div>
            {!confirming && (
              <div className="-mr-2 -mt-1 flex shrink-0">
                <Link to={`/log/${a.id}`} className="btn btn-ghost btn-sm !px-2.5" aria-label={`Edit ${a.organization}`}>
                  <Pencil className="size-4" />
                </Link>
                <button type="button" onClick={() => setConfirming(true)} className="btn btn-ghost btn-sm !px-2.5 hover:!text-danger" aria-label={`Delete ${a.organization}`}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            )}
          </div>
          {a.description && <p className="mt-1.5 line-clamp-2 text-ink-soft">{a.description}</p>}
          {noSupervisor || (
            <p className="mt-1.5 flex items-center gap-1.5 text-[0.8125rem] text-muted">
              <UserRound className="size-3.5 shrink-0" />
              <span className="truncate">{[a.supervisor_name, a.supervisor_email].filter(Boolean).join(' · ')}</span>
            </p>
          )}
          <AnimatePresence>
            {confirming && <ConfirmDelete busy={deleting} onCancel={() => setConfirming(false)} onConfirm={doDelete} />}
          </AnimatePresence>
        </div>
      </div>
    </motion.li>
  )
}
