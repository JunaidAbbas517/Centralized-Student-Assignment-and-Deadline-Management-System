import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, CircleDashed, Copy, ExternalLink, Globe, Inbox, Link2, Plus, Save, UserCheck, X } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { btn, btnGhost, Card, ErrorText, input, label, PageHeader, Pill, SectionTitle } from '../components/ui'
import { formatStamp } from '../lib/dates'
import { supabase } from '../lib/supabase'
import { useJumpTo } from '../lib/useJumpTo'
import { ACCENTS, pageSaveError, pageUrl, slugify, slugProblem } from '../lib/teacherPage'
import type { Course, JoinRequest, PageAccent, TeacherPageRow } from '../lib/types'
import { LoadingState } from './Dashboard'

type RequestRow = JoinRequest & {
  profiles: { full_name: string; email: string } | null
  courses: { name: string; course_code: string } | null
}

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null)
  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(null), 1600)
    } catch {
      // clipboard blocked; the link is visible to copy by hand
    }
  }
  return { copied, copy }
}

function Toggle({ checked, onChange, children, hint }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-indigo-100 ${checked ? 'bg-indigo-600' : 'bg-slate-300'}`}
      >
        <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : ''}`} />
      </span>
      <span>
        <span className="block text-sm font-medium text-slate-800">{children}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
    </label>
  )
}

function Counter({ value, max }: { value: string; max: number }) {
  return <span className={`font-mono text-[11px] ${value.length > max ? 'text-rose-600' : 'text-slate-400'}`}>{value.length}/{max}</span>
}

// ---------- Join requests ----------

function Requests({ rows, onChange }: { rows: RequestRow[]; onChange: () => void }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function decide(id: string, approve: boolean) {
    setBusy(id)
    setError(null)
    const { error } = await supabase.rpc('decide_join_request', { p_request: id, p_approve: approve })
    setBusy(null)
    if (error) setError(error.message)
    window.dispatchEvent(new Event('requests-changed'))
    onChange()
  }

  return (
    <Card className="rise !p-0 overflow-hidden" style={{ ['--i' as string]: 1 }}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <h2 className="flex items-center gap-2 text-base font-semibold"><Inbox size={18} className="text-indigo-600" aria-hidden="true" /> Join requests</h2>
        <Pill tone={rows.length ? 'changed' : 'neutral'}>{rows.length} waiting</Pill>
      </div>
      {rows.length === 0 ? (
        <p className="px-6 py-5 text-sm text-slate-500">
          No requests waiting. When a student asks to join one of your listed courses, the request appears here for you to approve.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 sm:px-6">
              <div className="min-w-0 sm:flex-1">
                <div className="font-semibold text-slate-900">{r.profiles?.full_name || 'Student'}</div>
                <div className="truncate text-sm text-slate-500">{r.profiles?.email}</div>
              </div>
              <div className="min-w-0 text-sm">
                <span className="font-mono text-xs text-slate-500">{r.courses?.course_code}</span>{' '}
                <span className="font-medium">{r.courses?.name}</span>
                <div className="text-xs text-slate-500">Asked {formatStamp(r.created_at)}</div>
              </div>
              <div className="flex gap-2">
                <button className={btn} disabled={busy === r.id} onClick={() => decide(r.id, true)}>
                  <UserCheck size={15} aria-hidden="true" /> Approve
                </button>
                <button className={btnGhost} disabled={busy === r.id} onClick={() => decide(r.id, false)}>
                  <X size={15} aria-hidden="true" /> Decline
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {error && <div className="px-6 pb-4"><ErrorText message={error} /></div>}
    </Card>
  )
}

// ---------- Page details ----------

const LIMITS = { title: 120, headline: 160, bio: 1200, office_hours: 160, contact_email: 200 }

function PageForm({ initial, exists, onSaved }: { initial: TeacherPageRow; exists: boolean; onSaved: (row: TeacherPageRow) => void }) {
  const [f, setF] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = <K extends keyof TeacherPageRow>(k: K, v: TeacherPageRow[K]) => {
    setF((prev) => ({ ...prev, [k]: v }))
    setSaved(false)
  }
  const slugError = slugProblem(f.slug)
  const theme = ACCENTS[f.accent]
  // The address students can open right now: the last saved one, not what is being typed.
  const [liveSlug, setLiveSlug] = useState(exists ? initial.slug : null)
  const { copied, copy } = useCopy()

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (slugError) return setError(`Page address: ${slugError}`)
    setBusy(true)
    setError(null)
    const row = {
      ...f,
      title: f.title.trim(),
      headline: f.headline.trim(),
      bio: f.bio.trim(),
      office_hours: f.office_hours.trim(),
      contact_email: f.contact_email.trim(),
      updated_at: new Date().toISOString(),
    }
    const { error } = await supabase.from('teacher_pages').upsert(row, { onConflict: 'instructor_id' })
    setBusy(false)
    if (error) return setError(pageSaveError(error.message, (error as { code?: string }).code))
    setSaved(true)
    setLiveSlug(row.slug)
    onSaved(row)
  }

  return (
    <Card className="rise" style={{ ['--i' as string]: 2 }}>
      <SectionTitle aside={exists ? <Pill tone={f.published ? 'completed' : 'neutral'}>{f.published ? 'Published' : 'Hidden'}</Pill> : undefined}>
        Page details
      </SectionTitle>
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="space-y-4">
          <div>
            <label htmlFor="slug" className="text-sm font-medium text-slate-700">Page address</label>
            <div className="mt-1.5 flex items-stretch overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100">
              <span className="hidden items-center bg-slate-50 px-3 font-mono text-xs text-slate-500 sm:flex">…/#/t/</span>
              <input
                id="slug"
                className="min-w-0 flex-1 px-3 py-2.5 font-mono text-sm outline-none"
                value={f.slug}
                onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                required
              />
              {liveSlug && (
                <button
                  type="button"
                  onClick={() => void copy(pageUrl(liveSlug), 'address')}
                  className="tap flex shrink-0 items-center gap-1.5 border-l border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                  title={pageUrl(liveSlug)}
                >
                  {copied === 'address' ? <Check size={15} className="text-emerald-600" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                  {copied === 'address' ? 'Copied' : 'Copy link'}
                </button>
              )}
            </div>
            <p className={`mt-1 text-xs ${slugError ? 'text-rose-600' : 'text-slate-500'}`}>
              {slugError ??
                (liveSlug && f.slug !== liveSlug
                  ? 'Save the page to use the new address. Copy link still copies the current one. Changing it breaks links you already shared.'
                  : 'Lower-case letters, numbers and hyphens. Changing it breaks links you already shared.')}
            </p>
            {liveSlug && <p className="mt-1 break-all font-mono text-[11px] text-slate-400">{pageUrl(liveSlug)}</p>}
          </div>
          <label className="block text-sm font-medium text-slate-700">
            <span className="flex justify-between">Title or position <Counter value={f.title} max={LIMITS.title} /></span>
            <input className={`${input} mt-1.5`} placeholder="Associate Professor, School of Computer Science" value={f.title} onChange={(e) => set('title', e.target.value)} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            <span className="flex justify-between">Headline <Counter value={f.headline} max={LIMITS.headline} /></span>
            <input className={`${input} mt-1.5`} placeholder="Machine learning and software engineering" value={f.headline} onChange={(e) => set('headline', e.target.value)} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            <span className="flex justify-between">About you <Counter value={f.bio} max={LIMITS.bio} /></span>
            <textarea className={`${input} mt-1.5 min-h-28`} placeholder="What you teach and how students should use this page." value={f.bio} onChange={(e) => set('bio', e.target.value)} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">Office hours
              <input className={`${input} mt-1.5`} placeholder="Tue 14:00-16:00, Room 402" value={f.office_hours} onChange={(e) => set('office_hours', e.target.value)} maxLength={LIMITS.office_hours} />
            </label>
            <label className="block text-sm font-medium text-slate-700">Contact email
              <input className={`${input} mt-1.5`} type="email" value={f.contact_email} onChange={(e) => set('contact_email', e.target.value)} maxLength={LIMITS.contact_email} />
            </label>
          </div>
          <div className="space-y-3 pt-1">
            <Toggle checked={f.show_email} onChange={(v) => set('show_email', v)} hint="Off: the email stays private and is not sent to visitors.">
              Show my contact email on the page
            </Toggle>
            <Toggle checked={f.published} onChange={(v) => set('published', v)} hint="Off: the page and its join links stop working until you turn it back on.">
              Page is published
            </Toggle>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className={`${label} mb-2`}>Colour</p>
            <div className="flex gap-2">
              {(Object.keys(ACCENTS) as PageAccent[]).map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-label={`${ACCENTS[a].name} colour`}
                  aria-pressed={f.accent === a}
                  title={ACCENTS[a].name}
                  onClick={() => set('accent', a)}
                  className={`tap h-9 w-9 rounded-full ring-offset-2 ${f.accent === a ? 'ring-2 ring-slate-900' : 'ring-1 ring-slate-200'}`}
                  style={{ background: `linear-gradient(135deg, ${ACCENTS[a].hero} 50%, ${ACCENTS[a].accent} 50%)` }}
                />
              ))}
            </div>
          </div>
          {/* Small live preview of the page header */}
          <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200" aria-label="Preview">
            <div className="p-4 text-white" style={{ background: theme.hero }}>
              <div className="text-[11px] font-semibold opacity-70">{f.title || 'Your title'}</div>
              <div className="mt-2 font-display text-[15px] font-semibold leading-snug">{f.headline || 'Learn with me.'}</div>
              <div className="text-[13px] font-semibold" style={{ color: theme.on }}>Never miss a deadline.</div>
              <div className="mt-3 inline-block rounded-lg px-2.5 py-1 text-[11px] font-semibold" style={{ background: theme.accent }}>Choose a course to join</div>
            </div>
            <div className="bg-white p-3 text-[11px] text-slate-500">Preview of your page header</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
          <button className={btn} disabled={busy}><Save size={16} aria-hidden="true" /> {busy ? 'Saving…' : exists ? 'Save page' : 'Create my page'}</button>
          {saved && <span className="flex items-center gap-1 text-sm text-emerald-700" role="status"><Check size={15} aria-hidden="true" /> Saved</span>}
          <ErrorText message={error} />
        </div>
      </form>
    </Card>
  )
}

// ---------- Courses on the page ----------

function CourseRow({ course, slug, onSaved }: { course: Course; slug: string | null; onSaved: (c: Course) => void }) {
  const [base, setBase] = useState(course)
  const [c, setC] = useState(course)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const { copied, copy } = useCopy()
  const dirty =
    c.show_on_page !== base.show_on_page || c.description !== base.description || c.schedule !== base.schedule
  const set = <K extends keyof Course>(k: K, v: Course[K]) => {
    setC((prev) => ({ ...prev, [k]: v }))
    setSaved(false)
  }

  async function save() {
    setBusy(true)
    setError(null)
    const next = { ...c, description: c.description.trim(), schedule: c.schedule.trim() }
    const { error } = await supabase
      .from('courses')
      .update({ show_on_page: next.show_on_page, description: next.description, schedule: next.schedule })
      .eq('id', c.id)
    setBusy(false)
    if (error) return setError(pageSaveError(error.message))
    setC(next)
    setBase(next)
    setSaved(true)
    onSaved(next)
  }

  return (
    <li className="py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="mr-2 font-mono text-xs text-slate-500">{c.course_code}</span>
          <span className="font-semibold text-slate-900">{c.name}</span>
        </div>
        <Toggle checked={c.show_on_page} onChange={(v) => set('show_on_page', v)}>Show on my page</Toggle>
      </div>
      {c.show_on_page && (
        <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <label className="block text-sm font-medium text-slate-700">
            <span className="flex justify-between">Short description <Counter value={c.description} max={300} /></span>
            <input className={`${input} mt-1.5`} placeholder="What students learn in this course" value={c.description} onChange={(e) => set('description', e.target.value)} />
          </label>
          <label className="block text-sm font-medium text-slate-700">Schedule
            <input className={`${input} mt-1.5`} placeholder="Mon 10:00-12:00" value={c.schedule} onChange={(e) => set('schedule', e.target.value)} maxLength={120} />
          </label>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button className={btn} disabled={!dirty || busy} onClick={save}><Save size={15} aria-hidden="true" /> {busy ? 'Saving…' : 'Save'}</button>
        {slug && base.show_on_page && (
          <button className={btnGhost} onClick={() => copy(pageUrl(slug, c.id), c.id)}>
            {copied === c.id ? <Check size={15} className="text-emerald-600" aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
            {copied === c.id ? 'Copied' : 'Copy join link'}
          </button>
        )}
        <Link to={`/courses/${c.id}`} className="tap inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
          Assignments and students <ArrowRight size={14} aria-hidden="true" />
        </Link>
        {saved && !dirty && <span className="text-sm text-emerald-700" role="status">Saved</span>}
        <ErrorText message={error} />
      </div>
    </li>
  )
}

/** Create a course straight from My page; it is listed on the page right away. */
function AddCourse({ instructorId, onAdded }: { instructorId: string; onAdded: () => void }) {
  const jump = useJumpTo('add')
  const [open, setOpen] = useState(jump.wanted)
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [schedule, setSchedule] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.from('courses').insert({
      instructor_id: instructorId,
      course_code: code.trim(),
      name: name.trim(),
      description: description.trim(),
      schedule: schedule.trim(),
      show_on_page: true,
    })
    setBusy(false)
    if (error) return setError(pageSaveError(error.message))
    setCode('')
    setName('')
    setDescription('')
    setSchedule('')
    setOpen(false)
    window.dispatchEvent(new Event('requests-changed')) // refreshes the sidebar's course count
    onAdded()
  }

  if (!open) {
    return (
      <button className={`${btnGhost} mt-4`} onClick={() => setOpen(true)}>
        <Plus size={16} aria-hidden="true" /> Add a course
      </button>
    )
  }
  return (
    <div ref={jump.ref} className="scroll-mt-32">
    <form onSubmit={submit} className="mt-4 grid gap-4 rounded-2xl bg-slate-50 p-5 ring-1 ring-inset ring-slate-200 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <label className="block text-sm font-medium text-slate-700">Course code
        <input className={`${input} mt-1.5 font-mono`} placeholder="CS550" value={code} onChange={(e) => setCode(e.target.value)} required autoFocus />
      </label>
      <label className="block text-sm font-medium text-slate-700">Course name
        <input className={`${input} mt-1.5`} placeholder="Deep Learning" value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
        <span className="flex justify-between">Short description <Counter value={description} max={300} /></span>
        <input className={`${input} mt-1.5`} placeholder="What students learn in this course" value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Schedule
        <input className={`${input} mt-1.5`} placeholder="Tue 10:00-12:00" value={schedule} onChange={(e) => setSchedule(e.target.value)} maxLength={120} />
      </label>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <button className={btn} disabled={busy}><Plus size={15} aria-hidden="true" /> {busy ? 'Adding…' : 'Add course to my page'}</button>
        <button type="button" className={btnGhost} onClick={() => setOpen(false)}>Cancel</button>
        <ErrorText message={error} />
      </div>
      <p className="text-xs text-slate-500 sm:col-span-2">
        The course appears on your page at once. Add assignments from the course page; they stay visible only to students you approve.
      </p>
    </form>
    </div>
  )
}

/** Where the teacher is in setting up: page, courses, listing, sharing. */
function Checklist({ hasPage, courses, listed }: { hasPage: boolean; courses: number; listed: number }) {
  const steps = [
    { done: hasPage, text: 'Create your page (details below)' },
    { done: courses > 0, text: 'Add your courses' },
    { done: listed > 0, text: 'Show at least one course on the page' },
    { done: hasPage && listed > 0, text: 'Share your page link with students' },
  ]
  if (steps.every((s) => s.done)) return null
  return (
    <Card className="rise !p-5" style={{ ['--i' as string]: 1 }}>
      <h2 className="text-base font-semibold">Set up your teacher page</h2>
      <ol className="mt-3 grid gap-2 sm:grid-cols-2">
        {steps.map((s, i) => (
          <li key={s.text} className={`flex items-center gap-2 text-sm ${s.done ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
            {s.done ? <Check size={16} className="text-emerald-600" aria-hidden="true" /> : <CircleDashed size={16} className="text-indigo-500" aria-hidden="true" />}
            <span className="font-mono text-xs">{i + 1}</span> {s.text}
          </li>
        ))}
      </ol>
    </Card>
  )
}

// ---------- Page ----------

export default function MyPage() {
  const { profile } = useAuth()
  const [row, setRow] = useState<TeacherPageRow | null>(null)
  const [courses, setCourses] = useState<Course[]>([])
  const [requests, setRequests] = useState<RequestRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { copied, copy } = useCopy()

  const load = useCallback(async () => {
    if (!profile) return
    const [p, c, r] = await Promise.all([
      supabase.from('teacher_pages').select('*').eq('instructor_id', profile.id).maybeSingle(),
      supabase.from('courses').select('*').order('course_code', { ascending: true }),
      supabase
        .from('join_requests')
        .select('*, profiles(full_name, email), courses(name, course_code)')
        .eq('status', 'pending')
        .order('created_at', { ascending: true }),
    ])
    setError(p.error?.message ?? c.error?.message ?? r.error?.message ?? null)
    setRow((p.data as TeacherPageRow | null) ?? null)
    setCourses(((c.data ?? []) as Course[]).filter((x) => x.instructor_id === profile.id && !x.archived))
    setRequests((r.data ?? []) as unknown as RequestRow[])
    setLoading(false)
  }, [profile])

  useEffect(() => {
    void load()
  }, [load])

  if (!profile) return null
  if (loading) return <LoadingState />

  const draft: TeacherPageRow = row ?? {
    instructor_id: profile.id,
    slug: slugify(profile.full_name || profile.email.split('@')[0]).padEnd(3, '0'),
    title: '',
    headline: '',
    bio: '',
    office_hours: '',
    contact_email: profile.email,
    show_email: false,
    accent: 'violet',
    published: true,
  }
  const live = row?.published ? row.slug : null

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Your public teacher page" title="My page">
        {live && (
          <>
            <button className={btnGhost} onClick={() => copy(pageUrl(live), 'page')}>
              {copied === 'page' ? <Check size={16} className="text-emerald-600" aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              {copied === 'page' ? 'Copied' : 'Copy page link'}
            </button>
            <Link to={`/t/${live}`} className={btn}><ExternalLink size={16} aria-hidden="true" /> View my page</Link>
          </>
        )}
      </PageHeader>
      <ErrorText message={error} />

      {!row && (
        <Card className="rise flex flex-wrap items-center gap-4 !border-indigo-200 !bg-indigo-50/60">
          <Globe size={22} className="text-indigo-600" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Create your teacher page</h2>
            <p className="text-sm text-slate-600">
              One link for all your courses. Students open it, pick a course and send a request; you approve who joins. Deadlines and grades stay private.
            </p>
          </div>
        </Card>
      )}

      <Checklist hasPage={!!row} courses={courses.length} listed={courses.filter((c) => c.show_on_page).length} />

      {row && <Requests rows={requests} onChange={load} />}

      <PageForm key={row ? 'saved' : 'new'} initial={draft} exists={!!row} onSaved={(r) => setRow(r)} />

      <Card className="rise" style={{ ['--i' as string]: 3 }}>
        <SectionTitle aside={<span className="text-sm text-slate-500">{courses.filter((c) => c.show_on_page).length} of {courses.length} listed</span>}>
          Courses on my page
        </SectionTitle>
        <p className="text-sm text-slate-500">
          Listed courses show their name, code, description and schedule. Assignments, deadlines and student lists are never public.
        </p>
        {courses.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">You have no active courses yet. Add your first one below.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {courses.map((c) => (
              <CourseRow key={c.id} course={c} slug={live} onSaved={(next) => setCourses((list) => list.map((x) => (x.id === next.id ? next : x)))} />
            ))}
          </ul>
        )}
        <AddCourse instructorId={profile.id} onAdded={load} />
      </Card>
    </div>
  )
}
