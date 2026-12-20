export const GOAL_HOURS = 40

/** Sum hours, rounded to 2 decimals to avoid float drift (0.1 + 0.2). */
export function totalHours(activities) {
  const cents = activities.reduce((sum, a) => sum + Math.round(Number(a.hours) * 100), 0)
  return cents / 100
}

export function formatHours(n) {
  const v = Number(n)
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, '')
}

/** Today's date in Ontario as YYYY-MM-DD (avoids UTC rolling over at 7pm). */
export function todayInToronto() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())
}

export function formatDate(iso, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-CA', opts)
}
