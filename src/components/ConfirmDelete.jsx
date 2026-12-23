import { motion } from 'motion/react'

/** Inline "are you sure" step, shared by the activity list and the edit page. */
export default function ConfirmDelete({ onCancel, onConfirm, busy = false }) {
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.28 }} className="overflow-hidden">
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-danger-soft p-2.5 pl-3.5">
        <span className="mr-auto text-[0.875rem] font-medium text-danger">Delete this activity? This can’t be undone.</span>
        <button type="button" onClick={onCancel} className="btn btn-ghost btn-sm" disabled={busy}>Cancel</button>
        <button type="button" onClick={onConfirm} className="btn btn-sm bg-danger text-white hover:bg-[#9a1d14]" disabled={busy} autoFocus>
          {busy ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </motion.div>
  )
}
