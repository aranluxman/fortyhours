// FortyHours: summary PDF + email.
// POST { action: 'pdf' }                       -> application/pdf download
// POST { action: 'email', include_guidance }   -> emails the PDF to the student (+ counsellor)
// POST { action: 'milestone' }                 -> if total >= 40 and not yet sent, emails congrats once
// Secrets: RESEND_API_KEY and RESEND_FROM (an address on a domain verified in Resend).
// Supabase provides URL/keys.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'npm:pdf-lib@1.17.1'

const GOAL = 40
const COOLDOWN_SECONDS = 60
// Only our own site (and local dev) may call this from a browser.
const ALLOWED_ORIGINS = [Deno.env.get('FH_ALLOWED_ORIGIN') || 'https://fortyhours.pages.dev', 'http://localhost:5173']
function corsFor(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? ''
  return {
    ...(ALLOWED_ORIGINS.includes(origin) ? { 'Access-Control-Allow-Origin': origin } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
}

type Profile = {
  id: string; full_name: string; school: string; student_number: string
  graduation_year: number | null; guidance_email: string | null
  congrats_sent_at: string | null; summary_sent_at: string | null
}
type Activity = {
  organization: string; activity_date: string; hours: number; description: string
  supervisor_name: string; supervisor_email: string
}

// ---------------------------------------------------------------- helpers
const sumHours = (list: Activity[]) => list.reduce((s, a) => s + Math.round(Number(a.hours) * 100), 0) / 100
const fmtHours = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ''))
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}
const todayToronto = () =>
  new Date().toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Toronto' })
const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

// Standard PDF fonts only cover Latin-1. Map smart punctuation, drop the rest.
function pdfSafe(s: string) {
  return (s ?? '')
    .replace(/[\u2018\u2019\u201B]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/gu, '') // emoji etc. can't be drawn: drop them
    .replace(/ {2,}/g, ' ').trim()
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number, maxLines = 99): string[] {
  const words = pdfSafe(text).split(' ').filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    let word = w
    // break very long words (emails, URLs)
    while (font.widthOfTextAtSize(word, size) > maxWidth) {
      let i = word.length
      while (i > 1 && font.widthOfTextAtSize(word.slice(0, i), size) > maxWidth) i--
      if (line) { lines.push(line); line = '' }
      lines.push(word.slice(0, i)); word = word.slice(i)
    }
    const test = line ? `${line} ${word}` : word
    if (font.widthOfTextAtSize(test, size) <= maxWidth) line = test
    else { if (line) lines.push(line); line = word }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = kept[maxLines - 1].replace(/.{0,3}$/, '...')
    return kept
  }
  return lines
}

// ---------------------------------------------------------------- PDF
async function buildPdf(profile: Profile, email: string, activities: Activity[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(`Community Involvement Hours - ${profile.full_name || email}`)
  doc.setAuthor('FortyHours')
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)

  const W = 612, H = 792, M = 48
  const ink = rgb(0.07, 0.125, 0.1), muted = rgb(0.37, 0.42, 0.4), line = rgb(0.86, 0.87, 0.85)
  const accent = rgb(0.055, 0.478, 0.322), paper = rgb(0.957, 0.953, 0.933)
  const total = sumHours(activities)
  const done = total >= GOAL

  // columns: date | organization+description | hours | supervisor | signature
  const cols = [
    { key: 'Date', x: M, w: 66 },
    { key: 'Organization & activity', x: M + 70, w: 176 },
    { key: 'Hours', x: M + 250, w: 38 },
    { key: 'Supervisor', x: M + 294, w: 128 },
    { key: 'Signature', x: M + 426, w: W - M - (M + 426) },
  ]

  const pages: PDFPage[] = []
  let page!: PDFPage
  let y = 0

  const text = (p: PDFPage, s: string, x: number, yy: number, size: number, f = font, color = ink) =>
    p.drawText(pdfSafe(s), { x, y: yy, size, font: f, color })

  const tableHeader = () => {
    page.drawRectangle({ x: M, y: y - 20, width: W - 2 * M, height: 22, color: paper })
    for (const c of cols) text(page, c.key.toUpperCase(), c.x + 4, y - 13, 7, bold, muted)
    y -= 28
  }

  const newPage = (first: boolean, withTable = true) => {
    page = doc.addPage([W, H]); pages.push(page)
    y = H - M
    if (!first) {
      text(page, `${profile.full_name || email} - Community Involvement Hours (continued)`, M, y - 10, 9, bold, muted)
      y -= 30
      if (withTable) tableHeader()
    }
  }

  // ---- page 1 header
  newPage(true)
  page.drawRectangle({ x: M, y: y - 4, width: 22, height: 22, color: ink })
  page.drawCircle({ x: M + 11, y: y + 7, size: 6.5, borderColor: rgb(0.24, 0.86, 0.59), borderWidth: 2.4 })
  text(page, 'FortyHours', M + 30, y + 2, 12, bold)
  text(page, `Generated ${todayToronto()}`, W - M - font.widthOfTextAtSize(`Generated ${todayToronto()}`, 9), y + 3, 9, font, muted)
  y -= 44
  text(page, 'Community Involvement Hours', M, y, 22, bold)
  y -= 18
  text(page, 'Ontario Secondary School Diploma (OSSD) - 40-hour requirement', M, y, 10.5, font, muted)
  y -= 28

  // ---- student info (2 columns)
  const info: [string, string][] = [
    ['Student', profile.full_name || '-'],
    ['Student number', profile.student_number || '-'],
    ['School', profile.school || '-'],
    ['Graduation year', profile.graduation_year ? String(profile.graduation_year) : '-'],
    ['Email', email],
    ['Guidance contact', profile.guidance_email || '-'],
  ]
  const colW = (W - 2 * M) / 2
  for (let i = 0; i < info.length; i += 2) {
    for (let j = 0; j < 2; j++) {
      const [k, v] = info[i + j]
      const x = M + j * colW
      text(page, k.toUpperCase(), x, y, 7, bold, muted)
      text(page, wrap(v, font, 11, colW - 12, 1)[0] ?? '-', x, y - 14, 11)
    }
    y -= 34
  }
  y -= 4

  // ---- total box
  page.drawRectangle({ x: M, y: y - 58, width: W - 2 * M, height: 62, color: done ? rgb(0.89, 0.953, 0.918) : paper })
  text(page, 'TOTAL HOURS', M + 16, y - 16, 7.5, bold, muted)
  text(page, fmtHours(total), M + 16, y - 46, 26, bold, done ? accent : ink)
  text(page, `of ${GOAL}`, M + 20 + bold.widthOfTextAtSize(fmtHours(total), 26), y - 46, 12, font, muted)
  const status = done ? 'Requirement complete' : `In progress - ${fmtHours(Math.round((GOAL - total) * 100) / 100)} hours remaining`
  text(page, 'STATUS', M + 220, y - 16, 7.5, bold, muted)
  text(page, status, M + 220, y - 36, 12, bold, done ? accent : ink)
  const orgs = new Set(activities.map((a) => a.organization.trim().toLowerCase())).size
  text(page, `${activities.length} ${activities.length === 1 ? 'activity' : 'activities'} - ${orgs} ${orgs === 1 ? 'organization' : 'organizations'}`, M + 220, y - 51, 9, font, muted)
  y -= 82

  // ---- table
  tableHeader()
  if (activities.length === 0) {
    text(page, 'No activities logged yet.', M + 4, y - 4, 10, font, muted)
    y -= 24
  }
  const sorted = [...activities].sort((a, b) => a.activity_date.localeCompare(b.activity_date))
  for (const a of sorted) {
    const orgLines = wrap(a.organization, bold, 9.5, cols[1].w - 8, 2)
    const descLines = a.description ? wrap(a.description, font, 8, cols[1].w - 8, 4) : []
    const supLines = [
      ...(a.supervisor_name ? wrap(a.supervisor_name, font, 9, cols[3].w - 8, 2) : []),
      ...(a.supervisor_email ? wrap(a.supervisor_email, font, 8, cols[3].w - 8, 2) : []),
    ]
    const rowH = Math.max(orgLines.length * 12 + descLines.length * 10, supLines.length * 11, 22) + 14
    if (y - rowH < M + 30) newPage(false)
    const top = y - 4
    text(page, fmtDate(a.activity_date), cols[0].x + 4, top - 6, 9)
    orgLines.forEach((l, i) => text(page, l, cols[1].x + 4, top - 6 - i * 12, 9.5, bold))
    descLines.forEach((l, i) => text(page, l, cols[1].x + 4, top - 6 - orgLines.length * 12 - i * 10, 8, font, muted))
    text(page, fmtHours(Number(a.hours)), cols[2].x + 4, top - 6, 10, bold)
    if (supLines.length === 0) text(page, '-', cols[3].x + 4, top - 6, 9, font, muted)
    supLines.forEach((l, i) => text(page, l, cols[3].x + 4, top - 6 - i * 11, i === 0 && a.supervisor_name ? 9 : 8, font, i === 0 && a.supervisor_name ? ink : muted))
    page.drawLine({ start: { x: cols[4].x + 4, y: y - rowH + 10 }, end: { x: W - M - 4, y: y - rowH + 10 }, thickness: 0.6, color: line })
    y -= rowH
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: line })
  }

  // ---- total row
  if (activities.length > 0) {
    if (y - 26 < M + 30) newPage(false)
    page.drawRectangle({ x: M, y: y - 24, width: W - 2 * M, height: 24, color: paper })
    text(page, 'TOTAL', cols[1].x + 4, y - 16, 8, bold, muted)
    text(page, fmtHours(total), cols[2].x + 4, y - 16, 10, bold, done ? accent : ink)
    y -= 24
  }

  // ---- declaration
  if (y < M + 130) newPage(false, false)
  y -= 28
  text(page, 'Student declaration', M, y, 11, bold)
  y -= 15
  for (const l of wrap('I confirm that the activities listed above are accurate and were completed outside of my scheduled class time, without pay.', font, 9, W - 2 * M)) {
    text(page, l, M, y, 9, font, muted); y -= 12
  }
  y -= 26
  const sig = (label: string, x: number, w: number) => {
    page.drawLine({ start: { x, y }, end: { x: x + w, y }, thickness: 0.7, color: muted })
    text(page, label, x, y - 11, 7.5, font, muted)
  }
  sig('Student signature', M, 200); sig('Date', M + 220, 90)
  sig('Parent/guardian signature (if under 18)', M + 330, W - 2 * M - 330)

  // ---- footers
  pages.forEach((p, i) => {
    text(p, 'Hours are self-reported by the student. Supervisors may be contacted to verify.', M, 26, 7.5, font, muted)
    const n = `Page ${i + 1} of ${pages.length}`
    text(p, n, W - M - font.widthOfTextAtSize(n, 7.5), 26, 7.5, font, muted)
  })

  return await doc.save()
}

// ---------------------------------------------------------------- email
function toBase64(bytes: Uint8Array) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

function emailHtml(kind: 'summary' | 'congrats', name: string, total: number, count: number) {
  const first = escapeHtml((name || '').split(' ')[0] || 'there')
  const headline = kind === 'congrats' ? 'You hit 40 hours.' : 'Your volunteer hours summary'
  const lead = kind === 'congrats'
    ? `Congratulations, ${first}! You’ve completed the 40 community involvement hours you need for your Ontario diploma.`
    : `Hi ${first}, here’s your up-to-date FortyHours summary.`
  const next = kind === 'congrats'
    ? 'Next step: print the attached PDF, get it signed, and hand it to your guidance office so your hours are on file.'
    : 'The attached PDF is formatted for your guidance office. Print it, collect signatures, and hand it in.'
  return `<!doctype html><html><body style="margin:0;background:#f4f3ee;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#12201a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:20px;padding:32px">
    <tr><td style="font-weight:700;font-size:15px;padding-bottom:24px">FortyHours</td></tr>
    <tr><td style="font-size:26px;font-weight:700;letter-spacing:-0.02em;line-height:1.15;padding-bottom:12px">${headline}</td></tr>
    <tr><td style="font-size:16px;line-height:1.55;color:#33413a;padding-bottom:20px">${lead}</td></tr>
    <tr><td style="background:${kind === 'congrats' ? '#e3f3ea' : '#f4f3ee'};border-radius:14px;padding:18px 20px">
      <div style="font-size:12px;font-weight:600;letter-spacing:0.06em;color:#5f6b65;text-transform:uppercase">Total hours</div>
      <div style="font-size:34px;font-weight:700;color:${kind === 'congrats' ? '#0e7a52' : '#12201a'}">${fmtHours(total)} <span style="font-size:16px;color:#5f6b65;font-weight:500">of ${GOAL} · ${count} ${count === 1 ? 'activity' : 'activities'}</span></div>
    </td></tr>
    <tr><td style="font-size:15px;line-height:1.55;color:#33413a;padding-top:20px">${next}</td></tr>
    <tr><td style="font-size:12px;color:#8a948f;padding-top:28px">Sent by FortyHours because you asked for your summary or reached 40 hours.</td></tr>
  </table></td></tr></table></body></html>`
}

// Resend's test sender (resend.dev) only delivers to the Resend account owner,
// so it counts as "not set up": real students would never get the email.
const EMAIL_NOT_READY = 'Email isn’t set up yet. The PDF download still works.'
const emailReady = () => {
  const from = Deno.env.get('RESEND_FROM') ?? ''
  return Boolean(Deno.env.get('RESEND_API_KEY') && from.includes('@') && !/@([\w-]+\.)*resend\.dev\b/i.test(from))
}

async function sendEmail(opts: { to: string[]; cc?: string[]; subject: string; html: string; pdf: Uint8Array; filename: string }) {
  if (!emailReady()) return { ok: false, error: EMAIL_NOT_READY }
  let res: Response
  try {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('RESEND_FROM'), to: opts.to, cc: opts.cc?.length ? opts.cc : undefined, subject: opts.subject, html: opts.html,
        attachments: [{ filename: opts.filename, content: toBase64(opts.pdf) }],
      }),
      signal: AbortSignal.timeout(20_000),
    })
  } catch (e) {
    console.error('Resend unreachable', String(e).slice(0, 500))
    return { ok: false, error: 'Couldn’t reach the email service. Try again in a minute.' }
  }
  if (res.ok) return { ok: true }
  const detail = await res.text()
  console.error('Resend error', res.status, detail.slice(0, 500))
  // 401/403: bad key, or the sending domain isn't verified in Resend yet.
  if (res.status === 401 || res.status === 403) return { ok: false, error: EMAIL_NOT_READY }
  return { ok: false, error: 'Couldn’t send the email right now. Try again in a few minutes.' }
}

// ---------------------------------------------------------------- handler
Deno.serve(async (req) => {
  const cors = corsFor(req)
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const authHeader = req.headers.get('Authorization') ?? ''
  const url = Deno.env.get('SUPABASE_URL')!
  // User-scoped client: Row Level Security limits reads to this student's rows.
  const userDb = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } })
  const { data: { user } } = await userDb.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''))
  if (!user?.email) return json({ error: 'Please sign in again.' }, 401)

  let body: { action?: string; include_guidance?: boolean }
  try { body = await req.json() } catch { body = {} }
  const action = body.action ?? 'pdf'
  if (!['pdf', 'email', 'milestone'].includes(action)) return json({ error: 'Unknown action.' }, 400)

  const [{ data: profile }, { data: activities, error: actErr }] = await Promise.all([
    userDb.from('fh_profiles').select('*').eq('id', user.id).maybeSingle(),
    userDb.from('fh_activities').select('organization, activity_date, hours, description, supervisor_name, supervisor_email').order('activity_date'),
  ])
  if (actErr || !profile) return json({ error: 'Couldn’t load your hours. Try again.' }, 500)
  const list = (activities ?? []) as Activity[]
  const total = sumHours(list)
  const p = profile as Profile
  const filename = `FortyHours-${(p.full_name || 'summary').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}.pdf`

  // Service-role client: only for server-owned columns (congrats_sent_at, summary_sent_at).
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  if (action === 'pdf') {
    const pdf = await buildPdf(p, user.email, list)
    return new Response(pdf, {
      headers: { ...cors, 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${filename}"` },
    })
  }

  if (action === 'milestone') {
    if (total < GOAL) return json({ sent: false, reason: 'below_goal', total })
    if (p.congrats_sent_at) return json({ sent: false, reason: 'already_sent', total })
    if (!emailReady()) return json({ sent: false, reason: 'email_not_configured', total })
    // Atomic claim: only one request can flip null -> now(), so the email goes out once.
    const { data: claimed } = await admin.from('fh_profiles').update({ congrats_sent_at: new Date().toISOString() })
      .eq('id', user.id).is('congrats_sent_at', null).select('id')
    if (!claimed?.length) return json({ sent: false, reason: 'already_sent', total })
    const pdf = await buildPdf(p, user.email, list)
    const r = await sendEmail({
      to: [user.email], subject: 'You did it: 40 volunteer hours complete', html: emailHtml('congrats', p.full_name, total, list.length), pdf, filename,
    })
    if (!r.ok) {
      await admin.from('fh_profiles').update({ congrats_sent_at: null }).eq('id', user.id) // allow a retry later
      return json({ sent: false, reason: 'send_failed', error: r.error, total })
    }
    return json({ sent: true, total })
  }

  // action === 'email'
  if (!emailReady()) return json({ error: EMAIL_NOT_READY, code: 'email_not_configured' }, 503)
  if (p.summary_sent_at && Date.now() - new Date(p.summary_sent_at).getTime() < COOLDOWN_SECONDS * 1000)
    return json({ error: 'You just sent one. Wait a minute before sending again.' }, 429)
  // Never send the student two copies if they typed their own email as the counsellor's.
  const guidance = (p.guidance_email ?? '').trim()
  const cc = body.include_guidance && guidance && guidance.toLowerCase() !== user.email.toLowerCase() ? [guidance] : []
  await admin.from('fh_profiles').update({ summary_sent_at: new Date().toISOString() }).eq('id', user.id)
  const pdf = await buildPdf(p, user.email, list)
  const r = await sendEmail({
    to: [user.email], cc, subject: `Your FortyHours summary: ${fmtHours(total)} of ${GOAL} hours`,
    html: emailHtml('summary', p.full_name, total, list.length), pdf, filename,
  })
  if (!r.ok) {
    await admin.from('fh_profiles').update({ summary_sent_at: null }).eq('id', user.id)
    return r.error === EMAIL_NOT_READY
      ? json({ error: EMAIL_NOT_READY, code: 'email_not_configured' }, 503)
      : json({ error: r.error }, 502)
  }
  return json({ sent: true, to: user.email, cc })
})
