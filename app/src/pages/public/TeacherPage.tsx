import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight, BellRing, CalendarClock, Check, CheckCircle2, Clock, Copy, FileCheck, History, Lock, Mail, Pencil, Presentation, Smartphone, UserCheck,
} from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { BrandMark } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { ACCENTS, pageUrl } from '../../lib/teacherPage'
import type { PublicCourse, PublicTeacherPage } from '../../lib/types'
import { initials, stripeColors, useTeacherPage } from './useTeacherPage'

export function PublicShell({ page, children }: { page?: PublicTeacherPage | null; children: ReactNode }) {
  const { session } = useAuth()
  const theme = ACCENTS[page?.accent ?? 'violet']
  return (
    <div className="min-h-screen bg-[#f5f5fa] text-slate-900">
      <header style={{ background: theme.hero }} className="border-b border-white/10">
        <div className="mx-auto flex max-w-[75rem] flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <Link to={page ? `/t/${page.slug}` : '/'} className="flex items-center gap-2.5 text-white">
            <BrandMark size={32} />
            <span className="font-display text-[15px] font-semibold tracking-tight">DeadlineHub</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-5 text-sm" aria-label="Page">
            {page && (
              <>
                <a href={`#/t/${page.slug}`} onClick={(e) => { e.preventDefault(); document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' }) }} className="hidden text-white/70 hover:text-white sm:inline">Courses</a>
                <a href={`#/t/${page.slug}`} onClick={(e) => { e.preventDefault(); document.getElementById('inside')?.scrollIntoView({ behavior: 'smooth' }) }} className="hidden text-white/70 hover:text-white sm:inline">What you get</a>
              </>
            )}
            <Link to="/" className="rounded-[10px] border border-white/25 px-4 py-2 font-semibold text-white hover:bg-white/10">
              {session ? 'My dashboard' : 'Log in'}
            </Link>
          </nav>
        </div>
      </header>
      {children}
      <section className="mx-auto max-w-[75rem] px-5 pb-10">
        <div className="flex flex-wrap items-center gap-4 rounded-[20px] border border-dashed border-slate-300 bg-white px-6 py-5">
          <Presentation size={22} className="text-indigo-600" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">Are you a teacher?</div>
            <div className="text-sm text-slate-500">Get your own page like this one. Students request to join, you approve, and every deadline reaches them.</div>
          </div>
          <Link to="/register/teacher" className="tap inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
            Register as a teacher <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <footer className="border-t border-slate-200 py-8 text-center text-xs text-slate-500">
        Powered by <Link to="/" className="font-semibold text-slate-700 hover:text-slate-900">DeadlineHub</Link> · Deadlines, reminders and changes in one place
      </footer>
    </div>
  )
}

export function PageMessage({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-lg px-5 py-24 text-center">
      <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 text-slate-600">{text}</p>
      <Link to="/" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-indigo-700 hover:text-indigo-800">
        Go to DeadlineHub <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  )
}

/** Shown to the page's own teacher: a quick way back to the editor. */
function OwnerBar({ slug }: { slug: string }) {
  const { profile } = useAuth()
  const [mine, setMine] = useState(false)
  useEffect(() => {
    if (profile?.role !== 'instructor') return
    let cancelled = false
    void supabase.from('teacher_pages').select('slug').eq('instructor_id', profile.id).maybeSingle().then(({ data }) => {
      if (!cancelled) setMine((data as { slug: string } | null)?.slug === slug)
    })
    return () => {
      cancelled = true
    }
  }, [profile, slug])
  if (!mine) return null
  return (
    <div className="bg-amber-50 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
      <div className="mx-auto flex max-w-[75rem] flex-wrap items-center justify-between gap-2 px-5 py-2.5">
        <span>This is your public page. Students see exactly this.</span>
        <Link to="/my-page" className="inline-flex items-center gap-1.5 font-semibold hover:underline">
          <Pencil size={14} aria-hidden="true" /> Edit page
        </Link>
      </div>
    </div>
  )
}

function CourseAction({ slug, course, accent }: { slug: string; course: PublicCourse; accent: string }) {
  const base = 'tap mt-auto flex items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-[15px] font-semibold'
  if (course.my_status === 'enrolled' || course.my_status === 'approved') {
    return (
      <Link to={`/courses/${course.id}`} className={`${base} bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100`}>
        <CheckCircle2 size={17} aria-hidden="true" /> Joined · Open course
      </Link>
    )
  }
  if (course.my_status === 'pending') {
    return (
      <div className={`${base} bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200`}>
        <Clock size={17} aria-hidden="true" /> Request sent · Waiting for approval
      </div>
    )
  }
  if (course.my_status === 'declined') {
    return <div className={`${base} bg-slate-100 text-slate-600`}>Request declined</div>
  }
  return (
    <Link to={`/t/${slug}/join/${course.id}`} className={`${base} text-white hover:brightness-110`} style={{ background: accent }}>
      Request to join <ArrowRight size={16} aria-hidden="true" />
    </Link>
  )
}

const BENEFITS = [
  { icon: CalendarClock, title: 'Every deadline in one list', text: 'All assignments from this course next to your other courses, sorted by what is due next.' },
  { icon: BellRing, title: 'Reminders before it is due', text: 'An in-app reminder two days before each deadline you have not handed in yet.' },
  { icon: History, title: 'A notice when a date moves', text: 'If a deadline changes you are told right away, and the old date stays in the history.' },
  { icon: FileCheck, title: 'Hand in and get feedback', text: 'Upload your work, see that it arrived, and read your marks and feedback in one place.' },
]

export default function TeacherPage() {
  const { slug } = useParams()
  const { page, loading } = useTeacherPage(slug)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    document.title = page ? `${page.name} · DeadlineHub` : 'DeadlineHub'
    return () => {
      document.title = 'DeadlineHub'
    }
  }, [page])

  if (loading) {
    return (
      <PublicShell>
        <p className="py-24 text-center font-mono text-xs uppercase tracking-[0.1em] text-slate-500" role="status">Loading…</p>
      </PublicShell>
    )
  }
  if (!page) {
    return (
      <PublicShell>
        <PageMessage title="Page not found" text="This teacher page does not exist or is not published right now. Check the link with your teacher." />
      </PublicShell>
    )
  }

  const theme = ACCENTS[page.accent]
  const stripes = stripeColors(theme.accent)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(pageUrl(page!.slug))
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // clipboard blocked
    }
  }

  return (
    <PublicShell page={page}>
      <OwnerBar slug={page.slug} />

      {/* Hero */}
      <section style={{ background: theme.hero }} className="text-white">
        <div className="mx-auto flex max-w-[75rem] flex-wrap items-center gap-12 px-5 pb-24 pt-14">
          <div className="min-w-0 flex-[999_1_34rem] space-y-6">
            <div className="rise flex items-center gap-4">
              <div
                className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-full font-display text-3xl font-semibold"
                style={{ background: `${theme.accent}33`, border: `3px solid ${theme.accent}`, color: theme.on }}
                aria-hidden="true"
              >
                {initials(page.name)}
              </div>
              <div>
                <div className="text-xl font-semibold">{page.name}</div>
                {page.title && <div className="mt-1 text-[15px] text-white/65">{page.title}</div>}
                {page.institution && <div className="mt-0.5 text-[15px] font-medium text-white/80">{page.institution}</div>}
              </div>
            </div>
            <h1
              className={`rise font-display font-semibold leading-[1.06] tracking-[-0.03em] ${
                page.headline.length > 40 ? 'text-[2.1rem] sm:text-[2.6rem]' : 'text-[2.6rem] sm:text-[3.4rem]'
              }`}
              style={{ ['--i' as string]: 1 }}>
              {page.headline || 'Learn with me.'}
              <br />
              <span style={{ color: theme.on }}>Never miss a deadline.</span>
            </h1>
            {page.bio && (
              <p className="rise max-w-[38rem] whitespace-pre-line text-[17px] leading-relaxed text-white/80" style={{ ['--i' as string]: 2 }}>
                {page.bio}
              </p>
            )}
            <div className="rise flex flex-wrap gap-3" style={{ ['--i' as string]: 3 }}>
              <a
                href={`#/t/${page.slug}`}
                onClick={(e) => { e.preventDefault(); document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' }) }}
                className="tap rounded-xl px-6 py-3.5 text-base font-semibold text-white hover:brightness-110"
                style={{ background: theme.accent }}
              >
                Choose a course to join
              </a>
              <Link to="/" className="tap rounded-xl border border-white/25 px-5 py-3.5 text-base font-semibold text-white hover:bg-white/10">
                Already joined? Log in
              </Link>
            </div>
            <ul className="flex flex-wrap gap-5 text-sm text-white/65">
              {['No app to install', 'Works on any phone', 'Free for students'].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><Check size={15} style={{ color: theme.on }} aria-hidden="true" /> {t}</li>
              ))}
            </ul>
          </div>

          {/* What stays private */}
          <div className="rise min-w-0 flex-[1_1_22rem] rounded-[22px] bg-white p-6 text-slate-900 shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)]" style={{ ['--i' as string]: 2 }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold">Your class space</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[13px] font-semibold text-slate-600">
                <Lock size={13} aria-hidden="true" /> Students only
              </span>
            </div>
            <div className="mt-3" aria-hidden="true">
              {[theme.soft, '#fff1db', '#e3f4ec'].map((bg, i) => (
                <div key={bg} className={`flex items-center gap-3 py-3 ${i < 2 ? 'border-b border-slate-100' : ''}`}>
                  <div className="h-11 w-11 shrink-0 rounded-xl" style={{ background: bg }} />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 rounded-md bg-slate-200/70" style={{ width: `${[70, 55, 62][i]}%` }} />
                    <div className="h-2.5 rounded-md bg-slate-100" style={{ width: `${[40, 35, 45][i]}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Deadlines, changes, announcements and grades appear here <strong>after you join</strong>. They are never shown on this public page.
            </p>
          </div>
        </div>
      </section>

      {/* Facts strip */}
      <section className="relative mx-auto -mt-11 max-w-[75rem] px-5">
        <div className="grid gap-4 rounded-[18px] border border-slate-200 bg-white px-7 py-5 shadow-[0_16px_36px_-24px_rgba(22,24,43,.3)] sm:grid-cols-3">
          <div>
            <div className="text-[13px] text-slate-500">Courses this semester</div>
            <div className="mt-1 text-lg font-semibold">{page.courses.length} {page.courses.length === 1 ? 'course' : 'courses'}</div>
          </div>
          <div>
            <div className="text-[13px] text-slate-500">Office hours</div>
            <div className="mt-1 text-lg font-semibold">{page.office_hours || 'By appointment'}</div>
          </div>
          <div>
            <div className="text-[13px] text-slate-500">How to join</div>
            <div className="mt-1 text-lg font-semibold">
              Request, teacher approves
            </div>
          </div>
        </div>
      </section>

      {/* Courses */}
      <section id="courses" className="mx-auto max-w-[75rem] scroll-mt-6 px-5 pb-8 pt-14">
        <h2 className="font-display text-[2rem] font-semibold tracking-tight">My courses</h2>
        <p className="mb-7 mt-1.5 text-slate-600">Pick your course. It joins your DeadlineHub dashboard, next to all your other courses.</p>
        {page.courses.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
            No courses are open for joining right now. Ask your teacher for an enrollment code.
          </p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {page.courses.map((c, i) => {
              const s = stripes[i % stripes.length]
              return (
                <li key={c.id} className="rise flex flex-col overflow-hidden rounded-[20px] border border-slate-200 bg-white" style={{ ['--i' as string]: i + 1 }}>
                  <div className="h-2" style={{ background: s.dot }} aria-hidden="true" />
                  <div className="flex flex-1 flex-col gap-3 p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full px-2.5 py-1 font-mono text-[12px] font-semibold" style={{ color: s.dot, background: s.soft }}>
                        {c.course_code}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-slate-500">
                        <UserCheck size={14} aria-hidden="true" /> Teacher approves
                      </span>
                    </div>
                    <h3 className="font-display text-[1.35rem] font-semibold leading-snug tracking-tight">{c.name}</h3>
                    {c.description && <p className="text-[15px] leading-relaxed text-slate-600">{c.description}</p>}
                    {c.schedule && <p className="flex items-center gap-1.5 text-sm text-slate-500"><Clock size={14} aria-hidden="true" /> {c.schedule}</p>}
                    <div className="mt-auto pt-2">
                      <CourseAction slug={page.slug} course={c} accent={s.dot} />
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* After joining */}
      <section id="inside" className="mx-auto max-w-[75rem] scroll-mt-6 px-5 py-12">
        <h2 className="font-display text-[2rem] font-semibold tracking-tight">What you get after joining</h2>
        <p className="mb-7 mt-1.5 text-slate-600">Everything below is private to the students of each course.</p>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((b) => (
            <li key={b.title} className="rounded-[20px] border border-slate-200 bg-white p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: theme.soft, color: theme.accent }}>
                <b.icon size={20} aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-semibold">{b.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{b.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Contact */}
      <section id="contact" className="mx-auto max-w-[75rem] px-5 pb-16">
        <div className="flex flex-wrap items-center gap-8 rounded-[22px] p-8 text-white" style={{ background: theme.hero }}>
          <div className="min-w-0 flex-[999_1_24rem]">
            <h2 className="font-display text-2xl font-semibold">Office hours and contact</h2>
            <p className="mt-2 text-white/75">{page.office_hours || 'Office hours by appointment.'}</p>
            {page.contact_email && (
              <a href={`mailto:${page.contact_email}`} className="mt-4 inline-flex items-center gap-2 font-semibold hover:underline" style={{ color: theme.on }}>
                <Mail size={16} aria-hidden="true" /> {page.contact_email}
              </a>
            )}
          </div>
          <div className="flex min-w-0 flex-[1_1_16rem] items-center gap-4 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-inset ring-white/10">
            <Smartphone size={28} style={{ color: theme.on }} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">Share this page with your class</div>
              <div className="truncate font-mono text-xs text-white/60">{pageUrl(page.slug)}</div>
            </div>
            <button onClick={copyLink} className="tap rounded-lg p-2 ring-1 ring-inset ring-white/20 hover:bg-white/10" aria-label={copied ? 'Copied' : 'Copy page link'} title="Copy link">
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
