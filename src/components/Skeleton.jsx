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

/** Placeholder shaped like the Progress page: title, ring, three tiles, rows. */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading your progress">
      <Bone className="h-3.5 w-36" />
      <Bone className="mt-3 h-9 w-72 max-w-full" />
      <div className="card mt-6 grid items-center gap-8 p-6 sm:p-8 md:grid-cols-[auto_1fr] md:gap-12">
        <span aria-hidden="true" className="mx-auto block aspect-square w-[208px] animate-pulse rounded-full border-[16px] border-ink/[0.07] sm:w-[248px]" />
        <div>
          <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map((i) => <Bone key={i} className="h-19 !rounded-2xl" />)}</div>
          <Bone className="mt-6 h-4 w-3/4" />
          <div className="mt-6 flex gap-3"><Bone className="h-12 w-32 !rounded-full" /><Bone className="h-12 w-44 !rounded-full" /></div>
        </div>
      </div>
      <div className="mt-8"><RowsSkeleton /></div>
    </div>
  )
}

/** Placeholder for a card holding a form. */
export function FormSkeleton({ fields = 4 }) {
  return (
    <div className="card space-y-5 p-5 sm:p-7" role="status" aria-label="Loading">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i}><Bone className="h-3.5 w-24" /><Bone className="mt-2 h-12 w-full !rounded-xl" /></div>
      ))}
    </div>
  )
}
