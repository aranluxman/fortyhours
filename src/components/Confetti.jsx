import { motion, useReducedMotion } from 'motion/react'

const COLORS = ['#0e7a52', '#3ddc97', '#a15c07', '#f2c14e', '#12201a']
// Golden-angle spread: looks random, but is the same every time.
const PIECES = Array.from({ length: 44 }, (_, i) => {
  const angle = i * 2.39996
  const reach = 110 + ((i * 53) % 170)
  return {
    x: Math.cos(angle) * reach,
    y: Math.sin(angle) * reach - 70,
    rotate: (i % 2 ? 1 : -1) * (180 + ((i * 47) % 360)),
    color: COLORS[i % COLORS.length],
    round: i % 3 === 0,
    delay: (i % 6) * 0.02,
  }
})

/** One burst from the middle of its parent. Nothing at all with reduced motion. */
export default function Confetti() {
  if (useReducedMotion()) return null
  return (
    <span aria-hidden="true" data-confetti className="pointer-events-none absolute left-1/2 top-1/2 z-20">
      {PIECES.map((p, i) => (
        <motion.span key={i} className={`absolute -ml-1 -mt-1 block ${p.round ? 'size-2 rounded-full' : 'h-3 w-1.5 rounded-[2px]'}`}
          style={{ background: p.color }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
          animate={{ x: [0, p.x, p.x * 1.08], y: [0, p.y, p.y + 190], opacity: [0, 1, 1, 0], scale: 1, rotate: p.rotate }}
          transition={{ duration: 1.9, delay: 0.5 + p.delay, ease: ['easeOut', 'easeIn'], opacity: { duration: 1.9, delay: 0.5 + p.delay, times: [0, 0.05, 0.7, 1] } }} />
      ))}
    </span>
  )
}
