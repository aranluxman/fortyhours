export const GOAL_HOURS = 40

const round2 = (n) => Math.round(n * 100) / 100

/** Sum hours, rounded to 2 decimals to avoid float drift (0.1 + 0.2). */
export function totalHours(activities) {
  const cents = activities.reduce((sum, a) => sum + Math.round(Number(a.hours) * 100), 0)
  return cents / 100
}

/** Hours left to reach the goal, never negative. */
export function hoursLeft(total) {
  return Math.max(0, round2(GOAL_HOURS - total))
}

export function formatHours(n) {
  const v = Number(n)
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, '')
}

/** "1 hour", "1.5 hours", "2 activities". Only exactly 1 is singular. */
export function plural(n, word, many = `${word}s`) {
  return `${formatHours(n)} ${Number(n) === 1 ? word : many}`
}

/** Today's date in Ontario as YYYY-MM-DD (avoids UTC rolling over at 7pm). */
export function todayInToronto() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())
}

export function formatDate(iso, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-CA', opts)
}
