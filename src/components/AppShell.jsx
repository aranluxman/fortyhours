import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigationType, Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { CircleGauge, ListChecks, Plus, Sparkles, FileText, LogOut } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Logo } from './Logo'
import { Bone } from './Skeleton'

const tabs = [
  { to: '/', label: 'Progress', icon: CircleGauge, end: true },
  { to: '/activities', label: 'Activities', icon: ListChecks },
  { to: '/discover', label: 'Discover', icon: Sparkles },
  { to: '/report', label: 'Report', icon: FileText },
]

export default function AppShell() {
  const { demo, profile, profileLoading, user, signOut } = useAuth()
  const location = useLocation()
  const navType = useNavigationType()
  // New pages start at the top. Back and forward keep the browser's own position.
  useEffect(() => { if (navType !== 'POP') window.scrollTo(0, 0) }, [location.pathname, navType])
  const name = profile?.full_name || user?.user_metadata?.full_name || user?.email || ''
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('')

  return (
    <div className="min-h-dvh overflow-x-clip">
      <a href="#main" className="btn btn-primary btn-sm sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:h-11 focus:px-4">Skip to content</a>
      {demo && (
        <div className="on-dark bg-ink text-white" role="region" aria-label="Demo mode">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <p className="text-[0.8125rem] leading-snug text-white/85">
              <strong className="text-white">Demo mode.</strong> Nothing is saved. Create an account to keep your hours.
            </p>
            <Link to="/login?mode=signup" className="btn btn-sm shrink-0 bg-mint text-ink hover:bg-white">Sign up</Link>
          </div>
        </div>
      )}

      {/* Top bar: translucent, content scrolls beneath it */}
      <header className="glass glass-top sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" aria-label="FortyHours home"><Logo /></Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.end}
                className={({ isActive }) =>
                  `relative rounded-full px-3.5 py-2 text-[0.9375rem] font-medium transition-colors ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`}>
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="topnav" className="absolute inset-0 rounded-full bg-ink/[0.07]"
                      transition={{ type: 'spring', bounce: 0, duration: 0.35 }} />}
                    <span className="relative">{t.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/log" className="btn btn-accent btn-sm hidden md:inline-flex"><Plus className="size-4" /> Log hours</Link>
            {profileLoading ? <Bone className="size-9 !rounded-full" /> : (
              <span className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-[0.8125rem] font-bold text-accent" title={name}>
                {initials || '?'}
              </span>
            )}
            <button onClick={signOut} className="btn btn-ghost btn-sm !px-2.5" aria-label={demo ? 'Leave the demo' : 'Sign out'} title={demo ? 'Leave the demo' : 'Sign out'}>
              <LogOut className="size-4.5" />
            </button>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-4 pb-[calc(8rem+env(safe-area-inset-bottom))] pt-6 outline-none sm:px-6 md:pb-16 md:pt-10">
        {/* Enter-only transition: never blocks input or double-mounts the next page */}
        <motion.div key={location.pathname}
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', bounce: 0, duration: 0.3 }}>
          <Outlet />
        </motion.div>
      </main>

      {/* Phone tab bar: floating glass capsule with the main action in the middle */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 px-3 md:hidden" aria-label="Main">
        <div className="glass glass-bottom mx-auto mb-3 flex max-w-md items-center justify-between rounded-[1.75rem] px-2 py-1.5">
          {tabs.slice(0, 2).map((t) => <TabItem key={t.to} {...t} />)}
          <Link to="/log" aria-label="Log hours"
            className="mx-1 flex size-13 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-[0_8px_20px_-6px_rgb(14_122_82/0.6)] transition-transform duration-100 active:scale-[0.97]">
            <Plus className="size-6" strokeWidth={2.5} />
          </Link>
          {tabs.slice(2).map((t) => <TabItem key={t.to} {...t} />)}
        </div>
      </nav>
    </div>
  )
}

function TabItem({ to, label, icon: Icon, end }) {
  return (
    <NavLink to={to} end={end}
      className={({ isActive }) =>
        `flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[0.6875rem] font-semibold transition-colors ${isActive ? 'text-accent' : 'text-muted'}`}>
      <Icon className="size-5.5" strokeWidth={2} />
      {label}
    </NavLink>
  )
}
