import { useState } from 'react'
import { motion } from 'motion/react'
import { Sparkles, MapPin, Info, Search, Footprints, RotateCcw } from 'lucide-react'
import { callFunction } from '../lib/supabase'
import { usePageTitle } from '../lib/usePageTitle'
import Spinner from '../components/Spinner'

const INTERESTS = ['Animals', 'Sports & coaching', 'Seniors', 'Environment', 'Tech help', 'Arts & music', 'Kids & tutoring', 'Food security', 'Health care', 'Events']
const STORE = 'fh-discover'

function loadSaved() {
  try { return JSON.parse(sessionStorage.getItem(STORE)) ?? {} } catch { return {} }
}

export default function Discover() {
  usePageTitle('Discover')
  const saved = loadSaved()
  const [city, setCity] = useState(saved.city ?? localStorage.getItem('fh-city') ?? '')
  const [picked, setPicked] = useState(saved.picked ?? [])
  const [extra, setExtra] = useState(saved.extra ?? '')
  const [result, setResult] = useState(saved.result ?? null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const interests = [...picked, extra.trim()].filter(Boolean).join(', ')
  const toggle = (i) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    if (city.trim().length < 2) return setError('Enter your city or town.')
    if (!interests) return setError('Pick at least one interest or type your own.')
    setLoading(true)
    setResult(null)
    try {
      const res = await callFunction('fh-find-opportunities', { city: city.trim(), interests })
      setResult(res)
      localStorage.setItem('fh-city', city.trim())
      sessionStorage.setItem(STORE, JSON.stringify({ city, picked, extra, result: res }))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <p className="eyebrow flex items-center gap-1.5"><Sparkles className="size-3.5" /> AI opportunity finder</p>
      <h1 className="mt-1 text-[2rem] font-bold">Find your next shift</h1>
      <p className="mt-1 max-w-xl text-muted">Tell us where you live and what you’re into. We’ll suggest five kinds of roles and how to find them.</p>

      <form onSubmit={onSubmit} className="card mt-6 space-y-5 p-5 sm:p-7" noValidate>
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

        {error && <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[0.875rem] text-danger">{error}</p>}

        <button type="submit" disabled={loading} className="btn btn-primary w-full sm:w-auto">
          {loading ? <><Spinner /> Finding ideas…</> : <><Search className="size-4" /> Find opportunities</>}
        </button>
      </form>

      {loading && <Skeletons />}

      {result && !loading && (
        <section className="mt-8" aria-live="polite">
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
                <h2 className="mt-3 text-[1.1875rem] font-bold">{s.title}</h2>
                <p className="mt-1.5 text-[0.9375rem] text-ink-soft">{s.why}</p>
                {s.where_to_look.length > 0 && (
                  <>
                    <p className="eyebrow mt-4">Where to look</p>
                    <ul className="mt-1.5 space-y-1.5 text-[0.9375rem] text-ink-soft">
                      {s.where_to_look.map((t) => <li key={t} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />{t}</li>)}
                    </ul>
                  </>
                )}
                {s.first_step && (
                  <div className="mt-auto pt-4">
                    <p className="flex gap-2 rounded-xl bg-paper p-3 text-[0.875rem]">
                      <Footprints className="mt-0.5 size-4 shrink-0 text-accent" />
                      <span><strong>This week:</strong> {s.first_step}</span>
                    </p>
                  </div>
                )}
              </motion.li>
            ))}
          </ol>
          <button onClick={onSubmit} className="btn btn-quiet btn-sm mt-5"><RotateCcw className="size-4" /> Get different ideas</button>
        </section>
      )}
    </div>
  )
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
