import { useEffect } from 'react'
import { animate, motion, useMotionValue, useTransform, useReducedMotion } from 'motion/react'
import { formatHours, GOAL_HOURS } from '../lib/hours'

/**
 * Hours ring. The arc springs from wherever it currently is (never from 0),
 * so logging or deleting an activity feels continuous.
 */
export default function ProgressRing({ hours, goal = GOAL_HOURS, size = 248, stroke = 18, track = "rgb(18 32 26 / 0.07)", className = '', children }) {
  const reduce = useReducedMotion()
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const target = Math.min(hours / goal, 1)
  const progress = useMotionValue(0)
  const dash = useTransform(progress, (p) => `${Math.max(p * c, 0.001)} ${c}`)
  const done = hours >= goal

  useEffect(() => {
    if (reduce) return progress.set(target)
    const controls = animate(progress, target, { type: 'spring', bounce: 0, duration: 0.9 })
    return () => controls.stop()
  }, [target, reduce, progress])

  const id = `ring-${size}`
  return (
    <div className={`relative aspect-square ${className}`} style={className ? undefined : { width: size }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img"
        aria-label={`${formatHours(hours)} of ${goal} hours completed`}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0E7A52" />
            <stop offset="100%" stopColor={done ? '#0E7A52' : '#3DDC97'} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round"
          style={{ strokeDasharray: dash }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}
