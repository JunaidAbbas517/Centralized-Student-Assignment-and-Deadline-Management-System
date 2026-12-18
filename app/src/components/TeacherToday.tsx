import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BookPlus, CalendarClock, Check, ChevronDown, Copy, FilePlus2, Globe, Inbox, PartyPopper, PenLine, UserCheck, X,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { formatDay, relativeLabel } from '../lib/dates'
import { supabase } from '../lib/supabase'
import { pageUrl } from '../lib/teacherPage'
import type { Course } from '../lib/types'
import type { AssignmentWithCourse } from '../lib/useAssignments'
import type { ClassWork } from '../lib/workStatus'
import { Card, CourseDot, ErrorText } from './ui'

interface Request {
  id: string
  profiles: { full_name: string } | null
  courses: { name: string; course_code: string } | null
}

/**
 * The teacher's home base: four one-click actions and a single list of everything that is waiting
 * for them (students to approve, work to grade, setup steps). Each item can be handled from here.
 */
export default function TeacherToday({
  courses, assignments, classWork,
}: {
  courses: Course[]
  assignments: AssignmentWithCourse[]
  classWork: Record<string, ClassWork>
}) {
  const { profile } = useAuth()
  const [requests, setRequests] = useState<Request[]>([])
  const [page, setPage] = useState<{ slug: string; published: boolean } | null | undefined>(undefined)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    if (!profile) return
    const [r, p] = await Promise.all([
      supabase.from('join_requests').select('id, profiles(full_name), courses(name, course_code)').eq('status', 'pending').order('created_at'),
      supabase.from('teacher_pages').select('slug, published').eq('instructor_id', profile.id).maybeSingle(),
    ])
    setRequests((r.data ?? []) as unknown as Request[])
    setPage((p.data as { slug: string; published: boolean } | null) ?? null)
  }, [profile])

  useEffect(() => {
    void load()
  }, [load])

  async function decide(id: string, approve: boolean) {
    setBusy(id)
    setError(null)
    const { error } = await supabase.rpc('decide_join_request', { p_request: id, p_approve: approve })
    setBusy(null)
    if (error) setError(error.message)
    window.dispatchEvent(new Event('requests-changed'))
    void load()
  }

  async function copyLink() {
    if (!page) return
    await navigator.clipboard?.writeText(pageUrl(page.slug)).catch(() => undefined)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const toGrade = assignments
    .filter((a) => (classWork[a.id]?.toGrade ?? 0) > 0)
    .sort((a, b) => a.current_deadline.localeCompare(b.current_deadline))
  const upcoming = assignments.filter((a) => !relativeLabel(a.current_deadline).overdue).slice(0, 8)
  const pageMissing = page === null
  const total = requests.length + toGrade.length + (pageMissing ? 1 : 0) + (courses.length === 0 ? 1 : 0)

  return (
    <div className="mb-6 space-y-4">
      {/* Quick actions */}
      <div className="rise relative z-20 grid grid-cols-2 gap-3 lg:grid-cols-4" style={{ ['--i' as string]: 1 }}>
        {courses.length === 0 ? (
          <Action to="/my-page?add" icon={FilePlus2} title="New assignment" hint="Add a course first" />
        ) : courses.length === 1 ? (
          <Action to={`/courses/${courses[0].id}?new`} icon={FilePlus2} title="New assignment" hint={courses[0].name} />
        ) : (
          <Picker icon={FilePlus2} title="New assignment" hint="Choose a course">
            {courses.map((c) => (
              <PickItem key={c.id} to={`/courses/${c.id}?new`}>
                <CourseDot courseId={c.id} /> <span className="truncate">{c.name}</span>
                <span className="ml-auto font-mono text-[11px] text-slate-400">{c.course_code}</span>
              </PickItem>
            ))}
          </Picker>
        )}
        {upcoming.length === 0 ? (
          <Action to="/assignments" icon={CalendarClock} title="Move a deadline" hint="No upcoming deadlines" />
        ) : (
          <Picker icon={CalendarClock} title="Move a deadline" hint="Students are told automatically">
            {upcoming.map((a) => (
              <PickItem key={a.id} to={`/assignments/${a.id}?move`}>
                <CourseDot courseId={a.course_id} /> <span className="truncate">{a.title}</span>
                <span className="ml-auto shrink-0 font-mono text-[11px] text-slate-400">{formatDay(a.current_deadline)}</span>
              </PickItem>
            ))}
          </Picker>
        )}
        <Action to="/my-page?add" icon={BookPlus} title="Add a course" hint="It appears on your page" />
        {page ? (
          <button type="button" onClick={() => void copyLink()} className={tile}>
            <TileBody icon={copied ? Check : Copy} title={copied ? 'Link copied' : 'Share my page'} hint={page.published ? 'Copy the link for students' : 'Your page is hidden'} />
          </button>
        ) : (
          <Action to="/my-page" icon={Globe} title="Set up my page" hint="Students join from it" />
        )}
      </div>

      {/* Everything waiting for the teacher */}
      <Card className="rise !p-0 overflow-hidden" style={{ ['--i' as string]: 2 }}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold">Needs you</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${total ? 'bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'}`}>
            {total ? `${total} ${total === 1 ? 'thing' : 'things'}` : 'All done'}
          </span>
        </div>
        {page === undefined ? null : total === 0 ? (
          <div className="flex items-center gap-3 px-6 py-6 text-sm text-slate-600">
            <PartyPopper size={20} className="text-emerald-600" aria-hidden="true" />
            You are all caught up. New requests and submissions will show up here.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {courses.length === 0 && (
              <Todo icon={BookPlus} title="Add your first course" sub="Then publish assignments and share your page.">
                <Link to="/my-page?add" className={smallBtn}>Add course <ArrowRight size={14} /></Link>
              </Todo>
            )}
            {pageMissing && (
              <Todo icon={Globe} title="Set up your public page" sub="Students find your courses there and ask to join.">
                <Link to="/my-page" className={smallBtn}>Set up <ArrowRight size={14} /></Link>
              </Todo>
            )}
            {requests.map((r) => (
              <Todo
                key={r.id}
                icon={Inbox}
                title={`${r.profiles?.full_name || 'A student'} wants to join`}
                sub={`${r.courses?.course_code ?? ''} ${r.courses?.name ?? ''}`.trim()}
              >
                <button className={`${smallBtn} !bg-indigo-600 !text-white !ring-0 hover:!bg-indigo-700`} disabled={busy === r.id} onClick={() => void decide(r.id, true)}>
                  <UserCheck size={14} aria-hidden="true" /> Approve
                </button>
                <button className={smallBtn} disabled={busy === r.id} onClick={() => void decide(r.id, false)} aria-label={`Decline ${r.profiles?.full_name ?? 'request'}`}>
                  <X size={14} aria-hidden="true" /> Decline
                </button>
              </Todo>
            ))}
            {toGrade.map((a) => {
              const n = classWork[a.id]?.toGrade ?? 0
              return (
                <Todo key={a.id} icon={PenLine} title={`Grade ${n} ${n === 1 ? 'submission' : 'submissions'}`} sub={`${a.title} · ${a.courses?.name ?? ''}`}>
                  <Link to={`/assignments/${a.id}`} className={smallBtn}>Grade now <ArrowRight size={14} /></Link>
                </Todo>
              )
            })}
          </ul>
        )}
        {error && <div className="px-6 pb-4"><ErrorText message={error} /></div>}
      </Card>
    </div>
  )
}

const tile =
  'tap flex w-full items-start gap-3 rounded-2xl border border-slate-200/80 bg-[var(--panel)] p-4 text-left shadow-[0_1px_2px_rgba(25,25,39,.04)] hover:border-indigo-200 hover:shadow-[0_8px_24px_-14px_rgba(84,67,204,.45)]'
const smallBtn =
  'tap inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 disabled:opacity-50'

type Icon = typeof Copy

function TileBody({ icon: I, title, hint, more }: { icon: Icon; title: string; hint: string; more?: boolean }) {
  return (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
        <I size={19} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 font-semibold text-slate-900">
          {title} {more && <ChevronDown size={15} className="text-slate-400 transition group-open:rotate-180" aria-hidden="true" />}
        </span>
        <span className="hidden truncate text-xs text-slate-500 sm:block">{hint}</span>
      </span>
    </>
  )
}

function Action({ to, icon, title, hint }: { to: string; icon: Icon; title: string; hint: string }) {
  return (
    <Link to={to} className={tile}>
      <TileBody icon={icon} title={title} hint={hint} />
    </Link>
  )
}

/** A quick action that first asks which course or assignment (a native disclosure, no extra state). */
function Picker({ icon, title, hint, children }: { icon: Icon; title: string; hint: string; children: ReactNode }) {
  return (
    <details className="group relative">
      <summary className={`${tile} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <TileBody icon={icon} title={title} hint={hint} more />
      </summary>
      <div className="absolute left-0 right-0 z-20 mt-2 max-h-72 min-w-[15rem] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_40px_-16px_rgba(25,25,39,.35)]">
        {children}
      </div>
    </details>
  )
}

function PickItem({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-800 hover:bg-indigo-50 hover:text-indigo-800">
      {children}
    </Link>
  )
}

function Todo({ icon: I, title, sub, children }: { icon: Icon; title: string; sub: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-3 px-6 py-3.5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <I size={18} className="shrink-0 text-indigo-600" aria-hidden="true" />
        <div className="min-w-0">
          <div className="truncate font-semibold text-slate-900">{title}</div>
          <div className="truncate text-sm text-slate-500">{sub}</div>
        </div>
      </div>
      <div className="flex shrink-0 gap-2 pl-[30px] sm:pl-0">{children}</div>
    </li>
  )
}
