import { GOAL_HOURS, todayInToronto, totalHours } from './hours'

const DAY = 86_400_000
const toDay = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / DAY
}
// Weeks start on Monday. Day 0 (1 Jan 1970) was a Thursday, hence the +3.
const weekOf = (day) => Math.floor((day + 3) / 7)

/**
 * One encouraging line from the student's own dates, or '' if there isn't
 * enough data to say something true.
 */
export function paceMessage(activities, todayIso = todayInToronto()) {
  const total = totalHours(activities)
  if (activities.length < 2 || total >= GOAL_HOURS) return ''
  const today = toDay(todayIso)
  const days = activities.map((a) => toDay(a.activity_date))

  // Weeks in a row, still alive if the latest one is this week or last week.
  const weeks = new Set(days.map(weekOf))
  let week = weekOf(today)
  if (!weeks.has(week)) week -= 1
  let streak = 0
  while (weeks.has(week)) { streak += 1; week -= 1 }
  if (streak >= 2) return `You’ve logged hours ${streak} weeks in a row.`

  // Otherwise project a finish month, once there are two weeks to judge by.
  const span = today - Math.min(...days)
  if (span < 14) return ''
  const daysLeft = Math.ceil((GOAL_HOURS - total) / (total / span))
  if (daysLeft > 730) return ''
  const finish = new Date((today + daysLeft) * DAY)
  const sameYear = finish.getUTCFullYear() === Number(todayIso.slice(0, 4))
  const when = finish.toLocaleDateString('en-CA', { month: 'long', timeZone: 'UTC', ...(sameYear ? {} : { year: 'numeric' }) })
  return `At your pace, you’ll finish by ${when}.`
}
