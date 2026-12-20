export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#12201A" />
      <circle cx="32" cy="32" r="19" fill="none" stroke="#2C3E35" strokeWidth="7" />
      <path d="M32 13a19 19 0 1 1-17.8 12.4" fill="none" stroke="#3DDC97" strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-[-0.01em] text-ink ${className}`}>
      <LogoMark />
      <span className="text-[1.0625rem]">FortyHours</span>
    </span>
  )
}
