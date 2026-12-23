import { formatDate, formatHours, hoursLeft, GOAL_HOURS } from '../lib/hours'
import { LogoMark } from './Logo'

/** Small picture of the PDF's first page: same header block, first three rows. */
export default function PdfPreview({ profile, email, activities, total }) {
  const done = total >= GOAL_HOURS
  const first = [...activities].sort((a, b) => a.activity_date.localeCompare(b.activity_date)).slice(0, 3)
  const info = [
    ['Student', profile.full_name], ['Student number', profile.student_number],
    ['School', profile.school], ['Graduation year', profile.graduation_year],
    ['Email', email], ['Guidance contact', profile.guidance_email],
  ]
  return (
    <div role="img" aria-label="Preview of the first page of your summary PDF"
      className="relative h-full overflow-hidden rounded-2xl bg-paper px-4 pt-4">
      <div aria-hidden="true" className="min-h-full rounded-t-md bg-white p-4 text-[0.5rem] leading-tight shadow-[var(--shadow-lift)]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[0.6875rem] font-bold"><LogoMark size={14} /> FortyHours</span>
          <span className="text-[0.4375rem] text-muted">Generated today</span>
        </div>
        <p className="mt-3 text-[0.8125rem] font-bold tracking-[-0.02em]">Community Involvement Hours</p>
        <p className="mt-0.5 text-muted">Ontario Secondary School Diploma (OSSD) - 40-hour requirement</p>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
          {info.map(([k, v]) => (
            <div key={k} className="min-w-0"><p className="text-[0.375rem] font-bold uppercase text-muted">{k}</p><p className="truncate">{v || '-'}</p></div>
          ))}
        </div>
        <div className={`mt-3 grid grid-cols-2 gap-4 rounded-sm px-2.5 py-2 ${done ? 'bg-accent-soft' : 'bg-paper'}`}>
          <p><span className="num text-[0.9375rem] font-bold">{formatHours(total)}</span> <span className="text-muted">of {GOAL_HOURS}</span></p>
          <p className="self-center font-bold">{done ? 'Requirement complete' : `In progress - ${formatHours(hoursLeft(total))} hours remaining`}</p>
        </div>
        <div className="mt-3 grid grid-cols-[3rem_1fr_1.5rem_3.25rem] gap-1.5 bg-paper px-1.5 py-1 text-[0.375rem] font-bold uppercase text-muted">
          <span>Date</span><span>Organization</span><span>Hours</span><span>Supervisor</span>
        </div>
        {first.map((a) => (
          <div key={a.id} className="grid grid-cols-[3rem_1fr_1.5rem_3.25rem] gap-1.5 border-b border-line px-1.5 py-1.5">
            <span>{formatDate(a.activity_date)}</span><span className="truncate font-bold">{a.organization}</span>
            <span className="num font-bold">{formatHours(a.hours)}</span><span className="truncate">{a.supervisor_name || a.supervisor_email || '-'}</span>
          </div>
        ))}
        {first.length === 0 && <p className="px-1.5 py-2 text-muted">No activities logged yet.</p>}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-paper to-transparent" />
    </div>
  )
}
