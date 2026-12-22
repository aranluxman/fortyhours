import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Sparkles, MapPin, Info, Search, Footprints, RotateCcw, Plus, Copy } from 'lucide-react'
import { callFunction } from '../lib/supabase'
import { demoSuggestions } from '../lib/demo'
import { useAuth } from '../lib/auth'
import { plural } from '../lib/hours'
import { usePageTitle } from '../lib/usePageTitle'
import { useToast } from '../components/Toast'
import Spinner from '../components/Spinner'

const INTERESTS = ['Animals', 'Sports & coaching', 'Seniors', 'Environment', 'Tech help', 'Arts & music', 'Kids & tutoring', 'Food security', 'Health care', 'Events']
const DEMO_START = { city: 'Markham', picked: ['Sports & coaching', 'Seniors'] }

function loadSaved(key) {
  try { return JSON.parse(sessionStorage.getItem(key)) ?? {} } catch { return {} }
}

export default function Discover() {
  usePageTitle('Discover')
  const { demo, user } = useAuth()
  const store = `fh-discover:${user.id}` // per student, in case a tab is shared
  const [saved] = useState(() => (demo ? DEMO_START : loadSaved(store)))
  const [city, setCity] = useState(saved.city ?? localStorage.getItem('fh-city') ?? '')
  const [picked, setPicked] = useState(saved.picked ?? [])
  const [extra, setExtra] = useState(saved.extra ?? '')
  const [result, setResult] = useState(saved.result ?? null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fresh, setFresh] = useState(0) // counts new result sets (not restored ones)
  const headingRef = useRef(null)
  const reduce = useReducedMotion()
  const toast = useToast()

  const interests = [...picked, extra.trim()].filter(Boolean).join(', ')
  const toggle = (i) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))

  async function find(exclude = []) {
    setError('')
    if (city.trim().length < 2) return setError('Enter your city or town.')
    if (!interests) return setError('Pick at least one interest or type your own.')
    const previous = result
    setLoading(true)
    setResult(null)
    try {
      const res = demo
        ? await demoSuggestions(city.trim())
        : await callFunction('fh-find-opportunities', { city: city.trim(), interests, exclude })
      // Remember everything shown for this search, so a third try is different too.
      const next = { ...res, city: city.trim(), shown: [...exclude, ...res.suggestions.map((s) => s.title)].slice(-20) }
      setResult(next)
      setFresh((n) => n + 1)
      if (demo) return // the demo saves nothing
      localStorage.setItem('fh-city', city.trim())
      sessionStorage.setItem(store, JSON.stringify({ city, picked, extra, result: next }))
    } catch (err) {
      setResult(previous) // keep the ideas they already had
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // New results: bring them into view and move focus to their heading.
  useEffect(() => {
    if (!fresh) return
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }, [fresh, reduce])

  async function copyStep(step) {
    try {
      await navigator.clipboard.writeText(step)
      toast('First step copied')
    } catch {
      toast('Couldn’t copy. Select the text and copy it instead.', 'error')
    }
  }

  return (
    <div>
      <p className="eyebrow flex items-center gap-1.5"><Sparkles className="size-3.5" /> AI opportunity finder</p>
      <h1 className="mt-1 text-[2rem] font-bold">Find your next shift</h1>
      <p className="mt-1 max-w-xl text-muted">Tell us where you live and what you’re into. We’ll suggest five kinds of roles and how to find them.</p>

      <form onSubmit={(e) => { e.preventDefault(); find() }} className="card mt-6 space-y-5 p-5 sm:p-7" noValidate>
        <div>
          <label htmlFor="city" className="label">City or town</label>
          <div className="relative max-w-sm">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-faint" />
            <input id="city" className="field pl-10" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Markham" maxLength={80} autoComplete="address-level2" />
          </div>
        </div>

        <div>
          <span className="label" id="interests-label">What are you into?</span>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="interests-label">
            {INTERESTS.map((i) => {
              const on = picked.includes(i)
              return (
                <button key={i} type="button" onClick={() => toggle(i)} aria-pressed={on}
                  className={`h-9 rounded-full px-3.5 text-[0.875rem] font-semibold transition active:scale-95 ${on ? 'bg-ink text-white' : 'bg-ink/[0.06] text-ink-soft hover:bg-ink/[0.1]'}`}>
                  {i}
                </button>
              )
            })}
          </div>
          <input aria-label="Other interests" className="field mt-3" value={extra} onChange={(e) => setExtra(e.target.value)}
            placeholder="Anything else? e.g. basketball, coding, cadets, speaking Tamil" maxLength={200} />
        </div>

        {error && !result && <ErrorNote text={error} />}

        <button type="submit" disabled={loading} className="btn btn-primary w-full sm:w-auto">
          {loading ? <><Spinner /> Finding ideas…</> : <><Search className="size-4" /> Find opportunities</>}
        </button>
      </form>

      {loading && <Skeletons />}

      {result && !loading && (
        <section className="mt-8">
          <h2 ref={headingRef} tabIndex={-1} className="mb-4 scroll-mt-24 text-[1.375rem] font-bold outline-none">{plural(result.suggestions.length, 'idea')}{result.city ? ` for ${result.city}` : ''}</h2>
          <div className="flex items-start gap-3 rounded-2xl bg-amber-soft p-4 text-amber">
            <Info className="mt-0.5 size-5 shrink-0" />
            <p className="text-[0.9375rem]"><strong>Suggestions, not real listings.</strong> {result.disclaimer.replace(/^AI suggestions, not real listings\.\s*/, '')}</p>
          </div>

          <ol className="mt-5 grid gap-4 md:grid-cols-2">
            {result.suggestions.map((s, i) => (
              <motion.li key={s.title + i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', bounce: 0, duration: 0.45, delay: i * 0.06 }}
                className="card flex flex-col p-5 sm:p-6 md:[&:last-child:nth-child(odd)]:col-span-2">
                <div className="flex items-start justify-between gap-3">
                  <span className="num flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[0.875rem] font-bold text-accent">{i + 1}</span>
                  {s.good_for && <span className="rounded-full bg-paper px-2.5 py-1 text-[0.75rem] font-semibold text-muted">{s.good_for}</span>}
                </div>
                <h3 className="mt-3 text-[1.1875rem] font-bold">{s.title}</h3>
                <p className="mt-1.5 text-[0.9375rem] text-ink-soft">{s.why}</p>
                {s.where_to_look.length > 0 && (
                  <>
                    <p className="eyebrow mt-4">Where to look</p>
                    <ul className="mt-1.5 space-y-1.5 text-[0.9375rem] text-ink-soft">
                      {s.where_to_look.map((t) => <li key={t} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />{t}</li>)}
                    </ul>
                  </>
                )}
                <div className="mt-auto pt-4">
                  {s.first_step && (
                    <p className="flex gap-2 rounded-xl bg-paper p-3 text-[0.875rem]">
                      <Footprints className="mt-0.5 size-4 shrink-0 text-accent" />
                      <span><strong>This week:</strong> {s.first_step}</span>
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link to={`/log?org=${encodeURIComponent(s.title)}`} className="btn btn-quiet btn-sm"><Plus className="size-4" /> Log hours here</Link>
                    {s.first_step && (
                      <button type="button" onClick={() => copyStep(s.first_step)} className="btn btn-ghost btn-sm"><Copy className="size-4" /> Copy first step</button>
                    )}
                  </div>
                </div>
              </motion.li>
            ))}
          </ol>
          {error && <div className="mt-5"><ErrorNote text={error} /></div>}
          {demo ? (
            <p className="mt-5 text-[0.9375rem] text-muted">
              These are samples. <Link to="/login?mode=signup" className="font-semibold text-accent underline underline-offset-2">Sign up</Link> to get fresh AI ideas for your own interests.
            </p>
          ) : <button type="button" onClick={() => find(result.shown ?? result.suggestions.map((s) => s.title))} className="btn btn-quiet mt-5"><RotateCcw className="size-4" /> Get different ideas</button>}
        </section>
      )}
    </div>
  )
}

function ErrorNote({ text }) {
  return <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[0.875rem] text-danger">{text}</p>
}

function Skeletons() {
  return (
    <div className="mt-8 grid gap-4 md:grid-cols-2" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="card animate-pulse p-6">
          <div className="size-8 rounded-full bg-ink/[0.06]" />
          <div className="mt-4 h-5 w-2/3 rounded bg-ink/[0.07]" />
          <div className="mt-3 h-3.5 w-full rounded bg-ink/[0.05]" />
          <div className="mt-2 h-3.5 w-5/6 rounded bg-ink/[0.05]" />
          <div className="mt-5 h-12 w-full rounded-xl bg-ink/[0.04]" />
        </div>
      ))}
    </div>
  )
}
