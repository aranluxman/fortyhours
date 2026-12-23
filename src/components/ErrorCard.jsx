import { CloudOff, RotateCcw } from 'lucide-react'

/** Something didn't load: say what to do next and offer it. */
export default function ErrorCard({ text, onRetry }) {
  return (
    <div role="alert" className="card mt-6 flex flex-col items-center px-6 py-12 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger"><CloudOff className="size-7" /></div>
      <p className="mt-4 max-w-sm font-medium">{text}</p>
      <button type="button" onClick={onRetry} className="btn btn-quiet mt-5"><RotateCcw className="size-4" /> Try again</button>
    </div>
  )
}
