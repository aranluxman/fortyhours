import { useEffect, useId } from 'react'
import { animate, motion, useMotionValue, useTransform, useReducedMotion } from 'motion/react'
import { formatHours, GOAL_HOURS } from '../lib/hours'

const MIN_ARC = 0.04 // one logged hour should still be easy to see

/**
 * Hours ring. The arc springs from wherever it currently is (or `from`), so
 * logging or deleting an activity feels continuous. `pulse` nudges it once.
 */
export default function ProgressRing({
  hours, from = 0, goal = GOAL_HOURS, size = 248, stroke = 18, pulse = false,
  track = 'rgb(18 32 26 / 0.07)', tick = 'rgb(18 32 26 / 0.3)', className = '', children,
}) {
  const reduce = useReducedMotion()
  const id = useId()
  const mid = size / 2
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const share = (h) => (h > 0 ? Math.min(Math.max(h / goal, MIN_ARC), 1) : 0)
  const target = share(hours)
  const done = hours >= goal

  const progress = useMotionValue(reduce ? target : share(from))
  const dash = useTransform(progress, (p) => `${Math.max(p * c, 0.001)} ${c}`)
  const visible = useTransform(progress, (p) => (p > 0.001 ? 1 : 0))
  const endX = useTransform(progress, (p) => mid + r * Math.cos(2 * Math.PI * p))
  const endY = useTransform(progress, (p) => mid + r * Math.sin(2 * Math.PI * p))

  useEffect(() => {
    if (reduce) return progress.set(target)
    const controls = animate(progress, target, { type: 'spring', bounce: 0, duration: 0.9 })
    return () => controls.stop()
  }, [target, reduce, progress])

  return (
    <motion.div className={`relative aspect-square max-w-full ${className}`} style={className ? undefined : { width: size }}
      animate={pulse && !reduce ? { scale: [1, 1.035, 1] } : undefined} transition={{ duration: 0.28, delay: 0.75, ease: 'easeInOut' }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} className="-rotate-90 overflow-visible" role="img"
        aria-label={`${formatHours(hours)} of ${goal} hours completed`}>
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0E7A52" />
            <stop offset="100%" stopColor={done ? '#0E7A52' : '#3DDC97'} />
          </linearGradient>
          <filter id={`${id}b`} x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation={stroke * 0.42} /></filter>
        </defs>
        <circle cx={mid} cy={mid} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {!done && (
          <motion.circle cx={endX} cy={endY} r={stroke * 0.62} fill="#3DDC97" filter={`url(#${id}b)`} style={{ opacity: visible }} />
        )}
        <motion.circle cx={mid} cy={mid} r={r} fill="none" stroke={`url(#${id}g)`} strokeWidth={stroke} strokeLinecap="round"
          style={{ strokeDasharray: dash, opacity: visible }} />
        {/* A tick every 10 hours, just inside the track */}
        {[0, 0.25, 0.5, 0.75].map((t) => {
          const [cos, sin] = [Math.cos(2 * Math.PI * t), Math.sin(2 * Math.PI * t)]
          const [a, b] = [r - stroke / 2 - 5, r - stroke / 2 - 10]
          return <line key={t} x1={mid + a * cos} y1={mid + a * sin} x2={mid + b * cos} y2={mid + b * sin} stroke={tick} strokeWidth="1.5" strokeLinecap="round" />
        })}
      </svg>
      <span aria-hidden="true" className="num absolute left-1/2 -translate-x-1/2 text-[0.6875rem] font-semibold leading-none opacity-70"
        style={{ top: `${((stroke + 14) / size) * 100}%` }}>{goal}</span>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </motion.div>
  )
}
