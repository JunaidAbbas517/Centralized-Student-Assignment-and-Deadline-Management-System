import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarClock, CheckCircle2, Clock, Eye, EyeOff, LogOut, UserCheck } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { btn, ErrorText, input, label, Segmented } from '../../components/ui'
import { formatDayTime, relativeLabel } from '../../lib/dates'
import { appUrl, supabase } from '../../lib/supabase'
import { ACCENTS, clearPendingJoin, readPendingJoin, savePendingJoin } from '../../lib/teacherPage'
import type { PublicCourse, PublicTeacherPage } from '../../lib/types'
import { PageMessage, PublicShell } from './TeacherPage'
import { initials, useTeacherPage } from './useTeacherPage'

type Result = 'enrolled' | 'pending'

function friendly(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'That email and password do not match an account.'
  if (/email not confirmed/i.test(message)) return 'Confirm your email first. Check your inbox for the link.'
  if (/already registered|already been registered/i.test(message)) return 'This email already has an account. Choose "I have an account" and log in.'
  if (/rate limit/i.test(message)) return 'Too many attempts. Wait a minute and try again.'
  return message
}

/** The card on the left: what the student is joining and what happens next. */
function CourseSummary({ page, course }: { page: PublicTeacherPage; course: PublicCourse }) {
  const theme = ACCENTS[page.accent]
  return (
    <div className="rounded-[22px] p-7 text-white" style={{ background: theme.hero }}>
      <p className="font-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: theme.on }}>You are joining</p>
      <h1 className="mt-3 font-display text-[2rem] font-semibold leading-tight tracking-tight">{course.name}</h1>
      <p className="mt-1 font-mono text-sm text-white/60">{course.course_code}</p>
      {course.description && <p className="mt-4 text-[15px] leading-relaxed text-white/80">{course.description}</p>}
      <div className="mt-6 flex items-center gap-3 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-inset ring-white/10">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-semibold"
          style={{ background: `${theme.accent}40`, color: theme.on }}
          aria-hidden="true"
        >
          {initials(page.name)}
        </div>
        <div className="min-w-0">
          <div className="font-semibold">{page.name}</div>
          {course.schedule && <div className="text-sm text-white/60">{course.schedule}</div>}
        </div>
      </div>
      <ol className="mt-6 space-y-3 text-sm text-white/80">
        <li className="flex gap-3"><span className="font-mono" style={{ color: theme.on }}>1</span> Create a free student account, or log in.</li>
        <li className="flex gap-3">
          <span className="font-mono" style={{ color: theme.on }}>2</span>
          Send a request. {page.name} reviews it and accepts you into the course.
        </li>
        <li className="flex gap-3"><span className="font-mono" style={{ color: theme.on }}>3</span> Once accepted, you stay in the course. Its deadlines and reminders appear on your dashboard.</li>
      </ol>
    </div>
  )
}

/** Sign up or log in without leaving the join page. */
function AuthPanel({ page, course, onAuthed }: { page: PublicTeacherPage; course: PublicCourse; onAuthed: () => void }) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const accent = ACCENTS[page.accent].accent

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setInfo(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(friendly(error.message))
      else onAuthed()
    } else {
      // Remembered in case the student has to confirm their email before the join can finish.
      savePendingJoin({ slug: page.slug, courseId: course.id })
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName.trim(), requested_role: 'student' }, emailRedirectTo: appUrl() },
      })
      if (error) {
        clearPendingJoin()
        setError(friendly(error.message))
      } else if (data.session) onAuthed()
      else {
        setInfo(`Almost done. We sent a confirmation link to ${email}. Open it in this browser and you will join ${course.name} automatically.`)
        setPassword('')
      }
    }
    setBusy(false)
  }

  return (
    <div>
      <Segmented<'signup' | 'login'>
        value={mode}
        onChange={(m) => { setMode(m); setError(null); setInfo(null) }}
        options={[
          { value: 'signup', label: 'New student' },
          { value: 'login', label: 'I have an account' },
        ]}
      />
      <h2 className="mt-6 text-[1.6rem] font-semibold leading-tight tracking-tight">
        {mode === 'signup' ? 'Create your student account' : 'Log in to join'}
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        {mode === 'signup' ? 'Free, and takes less than a minute.' : 'Use the account you already have on DeadlineHub.'}
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === 'signup' && (
          <label className="block text-sm font-medium text-slate-700">Full name
            <input className={`${input} mt-1.5`} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </label>
        )}
        <label className="block text-sm font-medium text-slate-700">Email
          <input className={`${input} mt-1.5`} type="email" autoComplete="email" placeholder="you@university.edu" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <div>
          <label htmlFor="join-password" className="text-sm font-medium text-slate-700">Password</label>
          <div className="relative mt-1.5">
            <input
              id="join-password"
              className={`${input} pr-12`}
              type={show ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={mode === 'signup' ? 8 : undefined}
              placeholder={mode === 'signup' ? 'At least 8 characters' : ''}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              aria-label={show ? 'Hide password' : 'Show password'}
              aria-pressed={show}
              className="tap absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-slate-400 hover:text-slate-700"
              onClick={() => setShow((v) => !v)}
            >
              {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <ErrorText message={error} />
        {info && <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">{info}</p>}
        <button className={`${btn} w-full !py-3 !text-[15px]`} style={{ background: accent }} disabled={busy}>
          {busy ? 'One moment…' : mode === 'signup'
            ? 'Create account and send request'
            : 'Log in and send request'}
        </button>
      </form>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Joining shares your name and email with {page.name} for this course only. Nothing else about you is shown publicly.
      </p>
    </div>
  )
}

interface Upcoming { id: string; title: string; current_deadline: string }

/** The "You're in" screen, with the first private deadlines now visible to the student. */
function Done({ page, course, result }: { page: PublicTeacherPage; course: PublicCourse; result: Result }) {
  const theme = ACCENTS[page.accent]
  const [upcoming, setUpcoming] = useState<Upcoming[] | null>(null)

  useEffect(() => {
    if (result !== 'enrolled') return
    let cancelled = false
    void supabase
      .from('assignments')
      .select('id, title, current_deadline')
      .eq('course_id', course.id)
      .order('current_deadline', { ascending: true })
      .then(({ data }) => {
        if (cancelled) return
        const now = Date.now()
        setUpcoming(((data ?? []) as Upcoming[]).filter((a) => new Date(a.current_deadline).getTime() > now).slice(0, 4))
      })
    return () => {
      cancelled = true
    }
  }, [course.id, result])

  if (result === 'pending') {
    return (
      <div className="rise">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
          <Clock size={26} aria-hidden="true" />
        </div>
        <h2 className="mt-5 text-[1.9rem] font-semibold leading-tight tracking-tight">Request sent</h2>
        <p className="mt-2 text-slate-600">
          {page.name} will review your request for <strong>{course.name}</strong>. You get a notification as soon as you are accepted,
          and the course then appears on your dashboard.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/" className={btn} style={{ background: theme.accent }}>Go to my dashboard <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link to={`/t/${page.slug}`} className="tap inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
            Back to {page.name}'s page
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="rise">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
        <CheckCircle2 size={28} aria-hidden="true" />
      </div>
      <h2 className="mt-5 text-[1.9rem] font-semibold leading-tight tracking-tight">You're in</h2>
      <p className="mt-2 text-slate-600">
        <strong>{course.name}</strong> is now on your dashboard. Here is what is coming up. Only students of this course can see it.
      </p>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white">
        <div className={`${label} flex items-center gap-2 border-b border-slate-100 px-5 py-3`}>
          <CalendarClock size={14} aria-hidden="true" /> Next deadlines
        </div>
        {upcoming === null ? (
          <p className="px-5 py-4 text-sm text-slate-500">Loading…</p>
        ) : upcoming.length === 0 ? (
          <p className="px-5 py-4 text-sm text-slate-500">No upcoming deadlines yet. You will be told when one is published.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {upcoming.map((a) => (
              <li key={a.id}>
                <Link to={`/assignments/${a.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-slate-900">{a.title}</span>
                    <span className="text-xs text-slate-500">{formatDayTime(a.current_deadline)}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold" style={{ color: theme.accent }}>{relativeLabel(a.current_deadline).text}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link to={`/courses/${course.id}`} className={btn} style={{ background: theme.accent }}>Open course <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link to="/" className="tap inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
          Go to my dashboard
        </Link>
      </div>
    </div>
  )
}

/** Remounts per course, so moving from one join link to another never carries over the last result. */
export default function JoinCourseRoute() {
  const { slug, courseId } = useParams()
  return <JoinCourse key={`${slug}/${courseId}`} />
}

function JoinCourse() {
  const { slug, courseId } = useParams()
  const { session, profile } = useAuth()
  const { page, loading } = useTeacherPage(slug)
  // Join without another click once the student has just signed up or logged in here,
  // or when they come back from an email confirmation link.
  const [auto, setAuto] = useState(() => readPendingJoin()?.courseId === courseId)
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const attempted = useRef(false)

  const course = page?.courses.find((c) => c.id === courseId)
  const isStudent = profile?.role === 'student'
  const already = course?.my_status === 'enrolled' || course?.my_status === 'approved' ? 'enrolled' : course?.my_status === 'pending' ? 'pending' : null

  const join = useCallback(async () => {
    if (!courseId) return
    setBusy(true)
    setError(null)
    const { data, error } = await supabase.rpc('join_course', { p_course: courseId })
    clearPendingJoin()
    setBusy(false)
    if (error) setError(error.message)
    else setResult(data as Result)
  }, [courseId])

  useEffect(() => {
    if (!session || !profile || !course) return
    if (!isStudent) {
      clearPendingJoin()
      return
    }
    if (already) {
      clearPendingJoin()
      return
    }
    if (auto && !attempted.current) {
      attempted.current = true
      void join()
    }
  }, [session, profile, course, isStudent, already, auto, join])

  // A remembered join for a course that is gone would otherwise send the student here on every login.
  useEffect(() => {
    if (!loading && !course && readPendingJoin()?.courseId === courseId) clearPendingJoin()
  }, [loading, course, courseId])

  if (loading) {
    return (
      <PublicShell>
        <p className="py-24 text-center font-mono text-xs uppercase tracking-[0.1em] text-slate-500" role="status">Loading…</p>
      </PublicShell>
    )
  }
  if (!page || !course) {
    return (
      <PublicShell page={page}>
        <PageMessage
          title="This course is not open for joining"
          text="The link may be old, or the teacher has closed joining for this course. Ask your teacher for a new link or an enrollment code."
        />
      </PublicShell>
    )
  }

  const theme = ACCENTS[page.accent]
  const shown: Result | null = result ?? already

  let panel
  if (shown) {
    panel = <Done page={page} course={course} result={shown} />
  } else if (!session) {
    panel = <AuthPanel page={page} course={course} onAuthed={() => setAuto(true)} />
  } else if (!profile || busy) {
    panel = <p className="py-16 text-center font-mono text-xs uppercase tracking-[0.1em] text-slate-500" role="status">{busy ? 'Joining…' : 'Loading your account…'}</p>
  } else if (!isStudent) {
    panel = (
      <div>
        <h2 className="text-[1.6rem] font-semibold leading-tight tracking-tight">Only student accounts can join</h2>
        <p className="mt-2 text-slate-600">
          You are logged in as {profile.full_name || profile.email}, an {profile.role} account. Log out and use a student account to join {course.name}.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className={btn} onClick={() => supabase.auth.signOut()}><LogOut size={16} aria-hidden="true" /> Log out</button>
          <Link to="/" className="tap inline-flex items-center rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">My dashboard</Link>
        </div>
      </div>
    )
  } else {
    panel = (
      <div>
        <p className={label}>Logged in as {profile.full_name || profile.email}</p>
        <h2 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-tight">
          Ask to join {course.name}?
        </h2>
        <p className="mt-2 text-slate-600">
          {page.name} approves each request. You get a notification when you are accepted, and the course stays on your dashboard.
        </p>
        <ErrorText message={error} />
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button className={`${btn} !px-6 !py-3 !text-[15px]`} style={{ background: theme.accent }} onClick={join} disabled={busy}>
            <UserCheck size={17} aria-hidden="true" /> Send request
          </button>
          <button className="tap rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100" onClick={() => supabase.auth.signOut()}>
            Not you? Log out
          </button>
        </div>
      </div>
    )
  }

  return (
    <PublicShell page={page}>
      <div className="mx-auto max-w-[68rem] px-5 py-10">
        <Link to={`/t/${page.slug}`} className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <ArrowLeft size={16} aria-hidden="true" /> {page.name}'s page
        </Link>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <CourseSummary page={page} course={course} />
          <div className="rounded-[22px] border border-slate-200 bg-white p-7 shadow-[0_16px_40px_-28px_rgba(22,24,43,.35)] sm:p-9">
            {panel}
          </div>
        </div>
      </div>
    </PublicShell>
  )
}
