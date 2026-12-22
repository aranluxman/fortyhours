/** Grey placeholder block. Shape it with classes so it matches the real content. */
export function Bone({ className = '' }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded-lg bg-ink/[0.07] ${className}`} />
}

/** Three rows shaped like ActivityRow. */
export function RowsSkeleton({ rows = 3 }) {
  return (
    <div className="card divide-y divide-line" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 px-4 py-4 sm:px-5">
          <Bone className="h-14 w-14 shrink-0 !rounded-2xl" />
          <div className="min-w-0 flex-1 pt-1.5">
            <Bone className={`h-4 ${['w-1/2', 'w-2/5', 'w-3/5'][i % 3]}`} />
            <Bone className="mt-2.5 h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}
