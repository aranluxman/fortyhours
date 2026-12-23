import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { Mail, ArrowRight, Sparkles, FileText, Clock, Play } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { friendlyAuthError } from '../lib/authErrors'
import { usePageTitle } from '../lib/usePageTitle'
import { LogoMark } from '../components/Logo'
import ProgressRing from '../components/ProgressRing'
import Spinner from '../components/Spinner'

const spring = { type: 'spring', bounce: 0, duration: 0.35 }

export default function AuthPage() {
  const { user, loading, demo, startDemo, exitDemo } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('mode') === 'signup' ? 'signup' : 'signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(null) // 'password' | 'link'
  const [error, setError] = useState('')
  const [sent, setSent] = useState(null) // { kind: 'link' | 'confirm', email }

  usePageTitle(mode === 'signup' ? 'Create account' : 'Sign in')

  // Coming here from the demo banner ends the demo.
  useEffect(() => { exitDemo() }, [exitDemo])

  if (!loading && user && !demo) return <Navigate to="/" replace />

  const redirectTo = `${window.location.origin}/`

  async function submitPassword(e) {
    e.preventDefault()
    setError('')
    if (mode === 'signup' && password.length < 8) return setError('Use a password with at least 8 characters.')
    setBusy('password')
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirectTo, data: { full_name: name.trim(), app: 'fortyhours' } },
        })
        if (error) throw error
        if (!data.session) setSent({ kind: 'confirm', email: email.trim() })
      }
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setBusy(null)
    }
  }

  async function sendLink() {
    setError('')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError('Enter your email first, then tap the link button.')
    setBusy('link')
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: redirectTo,
          shouldCreateUser: true,
          data: { full_name: name.trim(), app: 'fortyhours' },
        },
      })
      if (error) throw error
      setSent({ kind: 'link', email: email.trim() })
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand side */}
      <section className="relative overflow-hidden bg-ink px-5 pb-6 pt-5 text-white sm:px-8 lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 size-[28rem] rounded-full bg-[radial-gradient(circle,rgb(61_220_151/0.22),transparent_65%)]" />
        <div className="relative flex items-center gap-2 font-semibold">
          <LogoMark size={30} />
          <span className="text-[1.0625rem]">FortyHours</span>
        </div>

        <div className="relative mt-4 flex items-center gap-6 lg:mt-0 lg:flex-col lg:items-start lg:gap-10">
          <div className="hidden lg:block">
            <DemoRing />
          </div>
          <div>
            <h1 className="text-[1.75rem] font-bold sm:text-[2.25rem] lg:text-[3.25rem]">
              Your 40 hours,{' '}
              <br className="hidden lg:block" />
              <span className="text-mint">handled.</span>
            </h1>
            <p className="mt-1.5 text-white/75 lg:hidden">Log shifts, find new ones, send guidance the PDF.</p>
            <p className="mt-4 hidden max-w-md text-[1.0625rem] leading-relaxed text-white/75 lg:block">
              Every Ontario student needs 40 volunteer hours to graduate. Log each shift, find your next one, and hand
              guidance a clean summary.
            </p>
          </div>
        </div>

        <ul className="relative mt-8 hidden gap-5 text-[0.9375rem] text-white/75 lg:grid">
          <li className="flex items-center gap-3"><Clock className="size-5 text-mint" /> Log hours in under 30 seconds</li>
          <li className="flex items-center gap-3"><Sparkles className="size-5 text-mint" /> AI ideas for roles near you</li>
          <li className="flex items-center gap-3"><FileText className="size-5 text-mint" /> A summary PDF guidance will accept</li>
        </ul>
      </section>

      {/* Form side */}
      <section className="flex items-start justify-center px-5 py-7 lg:items-center lg:py-14">
        <div className="w-full max-w-[25rem]">
          <AnimatePresence mode="wait" initial={false}>
            {sent ? (
              <motion.div key="sent" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={spring}
                className="text-center">
                <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <Mail className="size-7" />
                </div>
                <h2 className="text-[1.75rem] font-bold">Check your email</h2>
                <p className="mt-2 text-muted">
                  {sent.kind === 'link' ? 'We sent a sign-in link to ' : 'We sent a confirmation link to '}
                  <strong className="text-ink">{sent.email}</strong>. Open it on this device to continue.
                </p>
                <button className="btn btn-ghost mt-6" onClick={() => setSent(null)}>Use a different email</button>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={spring}>
                <h2 className="text-[1.75rem] font-bold">{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h2>
                <p className="mt-1.5 text-muted">
                  {mode === 'signin' ? 'Pick up where you left off.' : 'Free for every Ontario student.'}
                </p>

                <Segmented value={mode} onChange={(m) => { setMode(m); setError('') }} />

                <form onSubmit={submitPassword} className="mt-6 space-y-4" noValidate>
                  <AnimatePresence initial={false}>
                    {mode === 'signup' && (
                      <motion.div key="name" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }} transition={spring} className="overflow-hidden">
                        <label className="label" htmlFor="name">Full name</label>
                        <input id="name" className="field" autoComplete="name" value={name}
                          onChange={(e) => setName(e.target.value)} placeholder="Jordan Lee" required />
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div>
                    <label className="label" htmlFor="email">Email</label>
                    <input id="email" type="email" className="field" autoComplete="email" inputMode="email" value={email}
                      onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required aria-describedby={error ? 'auth-error' : undefined} />
                  </div>
                  <div>
                    <label className="label" htmlFor="password">Password</label>
                    <input id="password" type="password" className="field" value={password}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'At least 8 characters' : ''} required aria-describedby={error ? 'auth-error' : undefined} />
                  </div>

                  {error && (
                    <p id="auth-error" role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[0.875rem] text-danger">{error}</p>
                  )}

                  <button type="submit" className="btn btn-primary w-full" aria-busy={busy === 'password'} disabled={!!busy || !email || !password}>
                    {busy === 'password' ? <><Spinner /> {mode === 'signin' ? 'Signing in…' : 'Creating account…'}</> : <>{mode === 'signin' ? 'Sign in' : 'Create account'} <ArrowRight className="size-4" /></>}
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3 text-[0.8125rem] text-faint">
                  <span className="h-px flex-1 bg-line-strong" /> or <span className="h-px flex-1 bg-line-strong" />
                </div>

                <button type="button" onClick={sendLink} className="btn btn-quiet w-full" aria-busy={busy === 'link'} disabled={!!busy}>
                  {busy === 'link' ? <><Spinner /> Sending link…</> : <><Mail className="size-4" /> Email me a sign-in link</>}
                </button>
                <p className="mt-3 text-center text-[0.8125rem] text-muted">No password needed. We’ll send a one-time link.</p>

                <button type="button" onClick={() => { startDemo(); navigate('/') }} className="btn btn-outline mt-4 w-full">
                  <Play className="size-4" /> Try the demo
                </button>
                <p className="mt-2 text-center text-[0.8125rem] text-muted">Look around with sample data. No account needed.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </main>
  )
}

function Segmented({ value, onChange }) {
  const options = [
    { id: 'signin', label: 'Sign in' },
    { id: 'signup', label: 'Create account' },
  ]
  return (
    <div className="mt-6 grid grid-cols-2 rounded-full bg-ink/[0.06] p-1" role="group" aria-label="Sign in or create an account">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}
          className={`relative h-10 rounded-full text-[0.875rem] font-semibold transition-colors ${value === o.id ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}>
          {value === o.id && (
            <motion.span layoutId="seg" transition={spring}
              className="absolute inset-0 rounded-full bg-surface shadow-[0_1px_3px_rgb(18_32_26/0.12)]" />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

function DemoRing() {
  return (
    <div className="relative w-fit rounded-full bg-white/[0.04] p-4">
      <span className="absolute -right-2 top-3 z-10 rounded-full bg-white px-2.5 py-1 text-[0.75rem] font-semibold text-ink">Example</span>
      <ProgressRing hours={27.5} size={200} stroke={16} track="rgb(255 255 255 / 0.1)" tick="rgb(255 255 255 / 0.4)">
        <span className="num text-[2.75rem] font-bold leading-none tracking-[-0.03em]">27.5</span>
        <span className="mt-1 text-[0.875rem] text-white/70">of 40 hours</span>
      </ProgressRing>
    </div>
  )
}
