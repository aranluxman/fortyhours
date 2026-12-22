/** Same title block on every page: eyebrow, big title, one line of help, optional action. */
export default function PageHeader({ eyebrow, icon: Icon, title, children, action }) {
  return (
    <header className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1.5 flex items-center gap-1.5">{Icon && <Icon className="size-3.5" />}{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {children && <div className="mt-1.5 max-w-xl text-pretty text-muted">{children}</div>}
      </div>
      {action}
    </header>
  )
}
