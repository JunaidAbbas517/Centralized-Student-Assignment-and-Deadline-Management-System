import { useState, type MouseEvent, type ReactNode } from 'react'
import { ChevronDown, FileSpreadsheet, Loader2, Users, UserX } from 'lucide-react'
import { classListSheet, gradebookSheets, loadReportData, missingWorkSheets, type RCourse } from '../lib/reports'
import { downloadXlsx, fileSlug } from '../lib/xlsx'
import { Card, CourseDot, ErrorText } from './ui'

/** Local date for file names, e.g. 2026-12-17. */
const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export async function exportGradebook(course: RCourse) {
  const data = await loadReportData([course.id])
  downloadXlsx(`${fileSlug(`${course.course_code} ${course.name}`)}-gradebook-${today()}`, gradebookSheets(course, data))
}

export async function exportClassList(course: RCourse) {
  const data = await loadReportData([course.id])
  downloadXlsx(`${fileSlug(`${course.course_code} ${course.name}`)}-class-list-${today()}`, [classListSheet(course, data)])
}

export async function exportMissingWork(courses: RCourse[]) {
  const data = await loadReportData(courses.map((c) => c.id))
  downloadXlsx(`missing-work-${today()}`, missingWorkSheets(courses, data))
}

/** Runs one export at a time and keeps its error, for any button that downloads a report. */
export function useExporter() {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  async function run(key: string, job: () => Promise<void>) {
    if (busy) return
    setBusy(key)
    setError(null)
    try {
      await job()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The report could not be created. Please try again.')
    } finally {
      setBusy(null)
    }
  }
  return { busy, error, run }
}

/** Dashboard card: the three Excel downloads, each one click away. */
export default function ExcelReports({ courses }: { courses: RCourse[] }) {
  const { busy, error, run } = useExporter()
  if (courses.length === 0) return null

  return (
    <Card className="rise !p-0" style={{ ['--i' as string]: 3 }}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold">Excel reports</h2>
          <p className="text-sm text-slate-500">Built from your latest data, ready to open in Excel or Google Sheets.</p>
        </div>
      </div>
      <div className="relative z-10 grid gap-3 p-4 sm:grid-cols-3">
        <ReportTile
          icon={FileSpreadsheet}
          title="Gradebook"
          hint="Marks for every student, with late and missing flags"
          courses={courses}
          busy={busy}
          id="gradebook"
          onPick={(c) => void run(`gradebook:${c.id}`, () => exportGradebook(c))}
        />
        <ReportTile
          icon={Users}
          title="Class list"
          hint="Names, emails and join dates"
          courses={courses}
          busy={busy}
          id="classlist"
          onPick={(c) => void run(`classlist:${c.id}`, () => exportClassList(c))}
        />
        <button
          type="button"
          className={tile}
          disabled={busy !== null}
          onClick={() => void run('missing', () => exportMissingWork(courses))}
        >
          <TileBody icon={busy === 'missing' ? Loader2 : UserX} spin={busy === 'missing'} title="Missing work" hint={`Who hasn't handed in, across ${courses.length === 1 ? 'your course' : `all ${courses.length} courses`}`} />
        </button>
      </div>
      {error && <div className="px-6 pb-4"><ErrorText message={error} /></div>}
    </Card>
  )
}

const tile =
  'tap flex w-full items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left hover:border-emerald-200 hover:shadow-[0_8px_24px_-14px_rgba(5,150,105,.45)] disabled:cursor-wait'

function TileBody({ icon: I, title, hint, more, spin }: { icon: typeof Users; title: string; hint: string; more?: boolean; spin?: boolean }) {
  return (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
        <I size={19} className={spin ? 'animate-spin' : undefined} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 font-semibold text-slate-900">
          {title} <span className="rounded bg-emerald-50 px-1.5 py-px font-mono text-[10px] font-medium text-emerald-700">.xlsx</span>
          {more && <ChevronDown size={15} className="ml-auto text-slate-400 transition group-open:rotate-180" aria-hidden="true" />}
        </span>
        <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>
      </span>
    </>
  )
}

/** A report made per course: one course downloads straight away, several open a short picker. */
function ReportTile({
  icon, title, hint, courses, busy, id, onPick,
}: {
  icon: typeof Users
  title: string
  hint: string
  courses: RCourse[]
  busy: string | null
  id: string
  onPick: (c: RCourse) => void
}) {
  const working = busy?.startsWith(`${id}:`) ?? false
  if (courses.length === 1) {
    return (
      <button type="button" className={tile} disabled={busy !== null} onClick={() => onPick(courses[0])}>
        <TileBody icon={working ? Loader2 : icon} spin={working} title={title} hint={hint} />
      </button>
    )
  }
  return (
    <details className="group relative">
      <summary className={`${tile} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <TileBody icon={working ? Loader2 : icon} spin={working} title={title} hint={hint} more />
      </summary>
      <div className="absolute left-0 right-0 z-20 mt-2 max-h-72 min-w-[15rem] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_40px_-16px_rgba(25,25,39,.35)]">
        <p className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Choose a course</p>
        {courses.map((c) => (
          <PickButton
            key={c.id}
            disabled={busy !== null}
            onClick={(e) => {
              e.currentTarget.closest('details')?.removeAttribute('open')
              onPick(c)
            }}
          >
            <CourseDot courseId={c.id} /> <span className="truncate">{c.name}</span>
            <span className="ml-auto shrink-0 font-mono text-[11px] text-slate-400">{c.course_code}</span>
          </PickButton>
        ))}
      </div>
    </details>
  )
}

function PickButton({ children, disabled, onClick }: { children: ReactNode; disabled: boolean; onClick: (e: MouseEvent<HTMLButtonElement>) => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-800 hover:bg-emerald-50 hover:text-emerald-900 disabled:opacity-50"
    >
      {children}
    </button>
  )
}
