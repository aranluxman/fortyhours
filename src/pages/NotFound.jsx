import { Link } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'
import { usePageTitle } from '../lib/usePageTitle'

export default function NotFound() {
  usePageTitle('Page not found')
  return (
    <div className="card mx-auto mt-6 flex max-w-lg flex-col items-center px-6 py-14 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Compass className="size-7" /></div>
      <h1 className="mt-4 text-[1.75rem] font-bold">That page doesn’t exist</h1>
      <p className="mt-1.5 text-muted">The link may be old or mistyped. Your hours are safe.</p>
      <Link to="/" className="btn btn-accent mt-6"><ArrowLeft className="size-4" /> Back to Progress</Link>
    </div>
  )
}
