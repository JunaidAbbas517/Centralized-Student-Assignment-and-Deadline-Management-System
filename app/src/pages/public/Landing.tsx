import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Bell, Building2, CalendarClock, Check, ChevronDown, FileCheck2, GraduationCap, History, Inbox, KeyRound, Link2,
  Menu, PenLine, Presentation, RefreshCw, ShieldCheck, UserCheck, Users, X, type LucideIcon,
} from 'lucide-react'
import { BrandMark } from '../../components/ui'

/**
 * Public landing page, shown at the app's root to visitors who are not logged in.
 * Section links scroll with JavaScript: the app uses hash routing, so `#pricing` would be read as a route.
 */
export default function Landing() {
  useReveal()
  useEffect(() => {
    document.title = 'CourseOne · From coursework to insight'
  }, [])

  return (
    <div className="landing min-h-screen bg-[#f6f6f9] text-slate-900">
      <Nav />
      <Hero />
      <Audience />
      <Pillars />
      <HowItWorks />
      <Features />
      <TwoWays />
      <Pricing />
      <Faq />
      <FinalCta />
      <Footer />
    </div>
  )
}

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

/**
 * Fades sections in as they scroll into view (instantly when reduced motion is preferred).
 * Uses a data attribute, not a class: React rewrites className on re-render and would hide them again.
 */
function useReveal() {
  useEffect(() => {
    const show = (e: Element) => e.setAttribute('data-shown', '')
    const pending = () => [...document.querySelectorAll<HTMLElement>('.landing .reveal:not([data-shown])')]
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      pending().forEach(show)
      return
    }
    // Anything that has reached the lower part of the screen, or was scrolled past quickly, is shown.
    let frame = 0
    const check = () => {
      frame = 0
      const line = window.innerHeight * 0.92
      pending().forEach((e) => {
        if (e.getBoundingClientRect().top < line) show(e)
      })
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }
    check()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])
}

const container = 'mx-auto w-full max-w-[76rem] px-5 sm:px-8'
const primary =
  'tap inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-[15px] font-semibold text-white shadow-[0_1px_0_rgba(255,255,255,.25)_inset,0_10px_24px_-10px_rgba(84,67,204,.7)] hover:bg-indigo-700'
const secondary =
  'tap inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-[15px] font-semibold text-slate-800 shadow-[0_1px_2px_rgba(25,25,39,.05)] hover:border-slate-300'
const eyebrow = 'font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-indigo-600'

function SectionHead({ kicker, title, sub, center = true }: { kicker: string; title: ReactNode; sub?: ReactNode; center?: boolean }) {
  return (
    <div className={`reveal max-w-[44rem] ${center ? 'mx-auto text-center' : ''}`}>
      <p className={eyebrow}>{kicker}</p>
      <h2 className="mt-3 text-[2.1rem] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[2.7rem]">{title}</h2>
      {sub && <p className="mt-4 text-[17px] leading-relaxed text-slate-600">{sub}</p>}
    </div>
  )
}

// ---------- Navigation ----------

const NAV: [string, string][] = [['features', 'Features'], ['how', 'How it works'], ['pricing', 'Pricing'], ['faq', 'FAQ']]

function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const go = (id: string) => {
    setOpen(false)
    scrollTo(id)
  }
  return (
    <header className={`sticky top-0 z-40 transition-[background,box-shadow] ${scrolled || open ? 'bg-white/85 shadow-[0_1px_0_rgba(25,25,39,.06)] backdrop-blur-xl' : ''}`}>
      <div className={`${container} flex h-16 items-center gap-6`}>
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2.5" aria-label="CourseOne, back to top">
          <BrandMark size={32} />
          <span className="font-display text-lg font-semibold tracking-tight">CourseOne</span>
        </button>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">
          {NAV.map(([id, label]) => (
            <button key={id} onClick={() => go(id)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
              {label}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/login" className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:block">Log in</Link>
          <Link to="/register/teacher" className="tap hidden rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 sm:block">Get started</Link>
          <button className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-slate-100 md:hidden">
          <div className={`${container} grid gap-1 py-3`}>
            {NAV.map(([id, label]) => (
              <button key={id} onClick={() => go(id)} className="rounded-lg px-3 py-2.5 text-left font-medium text-slate-700 hover:bg-slate-100">{label}</button>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link to="/login" className={secondary}>Log in</Link>
              <Link to="/register/teacher" className={primary}>Get started</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

// ---------- Hero ----------

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 right-[-10%] h-[40rem] w-[40rem] rounded-full bg-[radial-gradient(closest-side,rgba(134,118,228,.28),transparent)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-60 h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(closest-side,rgba(28,151,168,.14),transparent)]" />
      <div aria-hidden="true" className="landing-grid pointer-events-none absolute inset-0" />

      <div className={`${container} relative grid items-center gap-14 pb-20 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pb-28 lg:pt-20`}>
        <div>
          <p className="rise inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3 py-1 text-[13px] font-medium text-indigo-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" /> For teachers, schools, colleges and universities
          </p>
          <h1 className="rise mt-6 text-[2.75rem] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[3.6rem] xl:text-[4.25rem]" style={{ ['--i' as string]: 1 }}>
            From coursework{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-[#1c97a8] bg-clip-text text-transparent">to insight.</span>
          </h1>
          <p className="rise mt-6 max-w-[34rem] text-[18px] leading-relaxed text-slate-600" style={{ ['--i' as string]: 2 }}>
            CourseOne brings courses, students, assignments, submissions and grades together in one place, so teachers and
            schools see how every student is doing. Every deadline change stays on the record, and nothing gets lost in a group chat again.
          </p>
          <div className="rise mt-8 flex flex-wrap gap-3" style={{ ['--i' as string]: 3 }}>
            <Link to="/register/teacher" className={primary}>Start as a teacher <ArrowRight size={17} /></Link>
            <Link to="/register/institution" className={secondary}><Building2 size={17} /> Register your institution</Link>
          </div>
          <ul className="rise mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600" style={{ ['--i' as string]: 4 }}>
            {['Students join free', 'Set up in minutes', 'Works on any device'].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><Check size={15} className="text-emerald-600" /> {t}</li>
            ))}
          </ul>
        </div>
        <HeroVisual />
      </div>
    </section>
  )
}

/** A drawn preview of the product: the teacher's "Needs you" list over the deadline ribbon. */
function HeroVisual() {
  return (
    <div className="rise relative mx-auto w-full max-w-[36rem] lg:max-w-none" style={{ ['--i' as string]: 2 }}>
      <div className="rounded-[26px] border border-white/70 bg-white/60 p-2.5 shadow-[0_40px_80px_-40px_rgba(25,25,39,.45)] backdrop-blur">
        <div className="overflow-hidden rounded-[20px] border border-slate-200/80 bg-white">
          <div className="flex items-center gap-1.5 border-b border-slate-100 px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-[#f0b5a8]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#f2d58f]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#a9dbbf]" />
            <span className="ml-3 truncate rounded-md bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] text-slate-400">courseone · Teacher workspace</span>
          </div>
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">Thursday</p>
                <p className="font-display text-xl font-semibold tracking-tight">Good morning, Dr. Wang.</p>
              </div>
              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700 ring-1 ring-inset ring-orange-200">3 things</span>
            </div>
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100">
              <MockRow icon={Inbox} title="Chen Mei wants to join" sub="CS530 Medical Image Analysis">
                <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white"><UserCheck size={12} /> Approve</span>
              </MockRow>
              <MockRow icon={PenLine} title="Grade 4 submissions" sub="Lab 3 · Machine Learning">
                <span className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">Grade now</span>
              </MockRow>
              <MockRow icon={CalendarClock} title="Quiz 4 is due tomorrow" sub="18 of 24 students submitted">
                <span className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">Open</span>
              </MockRow>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5">
              <div className="mb-1 flex justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-slate-400">
                <span>The next two weeks</span><span className="text-orange-600">Moved +4 days</span>
              </div>
              <LightRibbon />
            </div>
          </div>
        </div>
      </div>

      {/* Floating notification, as a student sees it */}
      <div className="landing-float absolute -bottom-6 -left-3 w-[17rem] rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_24px_48px_-20px_rgba(25,25,39,.4)] sm:-left-8">
        <div className="flex gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-100"><RefreshCw size={16} /></span>
          <div className="min-w-0 text-sm">
            <p className="font-semibold">Deadline moved</p>
            <p className="text-slate-500">Segmentation Report: <s>Sat 26</s> → <b className="text-slate-800">Wed 30</b></p>
          </div>
        </div>
      </div>
      <div className="landing-float-slow absolute -right-2 -top-5 hidden items-center gap-2 rounded-full border border-emerald-100 bg-white px-3.5 py-2 text-sm font-semibold text-emerald-700 shadow-[0_18px_36px_-18px_rgba(25,25,39,.35)] sm:flex">
        <Check size={15} /> Submitted on time
      </div>
    </div>
  )
}

function MockRow({ icon: I, title, sub, children }: { icon: LucideIcon; title: string; sub: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-3.5 py-3">
      <I size={16} className="shrink-0 text-indigo-600" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{title}</p>
        <p className="truncate text-xs text-slate-500">{sub}</p>
      </div>
      <div className="hidden shrink-0 sm:block">{children}</div>
    </div>
  )
}

function LightRibbon() {
  const pins = [
    { x: 14, c: '#9d9db0' },
    { x: 31, c: '#2e9d72' },
    { x: 43, c: '#3d63dd' },
    { x: 58, c: '#8676e4' },
    { x: 86, c: '#e0693b' },
  ]
  return (
    <svg viewBox="0 0 100 34" className="w-full" aria-hidden="true">
      {Array.from({ length: 15 }, (_, i) => (
        <line key={i} x1={i * 7.1 + 1} x2={i * 7.1 + 1} y1="2" y2="28" stroke="#191927" strokeOpacity=".06" strokeWidth=".2" />
      ))}
      <rect x="0" y="2" width="24" height="26" fill="#191927" fillOpacity=".03" />
      <line x1="0" x2="100" y1="16" y2="16" stroke="#cbcbd8" strokeWidth=".4" />
      <line x1="24" x2="24" y1="2" y2="28" stroke="#5443cc" strokeWidth=".35" />
      <path d="M 70 16 C 70 30, 86 30, 86 16" fill="none" stroke="#e0693b" strokeWidth=".5" strokeDasharray="1.2 1.2" strokeLinecap="round" />
      <circle cx="70" cy="16" r="1.2" fill="#fff" stroke="#e0693b" strokeWidth=".35" strokeDasharray=".6 .5" />
      {pins.map((p) => (
        <circle key={p.x} cx={p.x} cy="16" r="1.5" fill={p.c} stroke="#fff" strokeWidth=".6" />
      ))}
      <circle cx="24" cy="16" r="1.1" fill="#5443cc" />
    </svg>
  )
}

// ---------- Who it is for ----------

function Audience() {
  const items: [LucideIcon, string][] = [
    [Presentation, 'Independent teachers'], [GraduationCap, 'Tutors and academies'], [Building2, 'Schools and colleges'], [Users, 'University departments'],
  ]
  return (
    <section className="border-y border-slate-200/70 bg-white/60">
      <div className={`${container} flex flex-wrap items-center justify-center gap-x-10 gap-y-4 py-7`}>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">Built for</span>
        {items.map(([I, t]) => (
          <span key={t} className="flex items-center gap-2 text-[15px] font-semibold text-slate-600"><I size={18} className="text-slate-400" /> {t}</span>
        ))}
      </div>
    </section>
  )
}

// ---------- The three promises ----------

function Pillars() {
  const items: [LucideIcon, string, string, string][] = [
    [Link2, 'One link to join', 'Share your page link. Students ask to join your course and you approve them with one click. No codes to read out, no spreadsheets.', 'bg-indigo-50 text-indigo-600 ring-indigo-100'],
    [History, 'Deadlines on the record', 'Move a deadline and every enrolled student is told at once. The old date stays in the history, so nobody can say they were not told.', 'bg-orange-50 text-orange-600 ring-orange-100'],
    [FileCheck2, 'Work and grades together', 'Students hand in files and links before the deadline. You grade, write feedback and return it, all in the same place.', 'bg-emerald-50 text-emerald-600 ring-emerald-100'],
  ]
  return (
    <section className="py-24 sm:py-28">
      <div className={container}>
        <SectionHead
          kicker="Why CourseOne"
          title={<>Coursework without the chaos</>}
          sub="Deadlines, files and grades spread across chats, emails and notice boards get lost. CourseOne keeps every course, assignment, submission and grade in one place that teachers and students both trust."
        />
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {items.map(([I, t, d, tone], i) => (
            <div key={t} className="reveal rounded-[22px] border border-slate-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(25,25,39,.04)]" style={{ ['--d' as string]: `${i * 90}ms` }}>
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ${tone}`}><I size={22} /></span>
              <h3 className="mt-5 text-xl font-semibold">{t}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------- How it works ----------

function HowItWorks() {
  const [who, setWho] = useState<'teacher' | 'student'>('teacher')
  const steps = who === 'teacher'
    ? [
        ['Create your account', 'Sign up as a teacher. Once you are verified, your workspace is ready.'],
        ['Build your page and courses', 'Add a short bio, your office hours and your courses. Your page gets its own link.'],
        ['Share one link', 'Send it in your class group. Students ask to join and you approve them from your dashboard.'],
        ['Teach, move dates, grade', 'Publish assignments, move deadlines when plans change and grade work as it arrives.'],
      ]
    : [
        ['Open your teacher’s link', 'See the teacher’s courses, schedule and office hours, with no account needed to look.'],
        ['Ask to join', 'Create a free account in seconds and send a join request for the course.'],
        ['Get accepted', 'You get a notification the moment your teacher approves you.'],
        ['Never miss a deadline', 'Every course from every teacher on one dashboard and calendar, with reminders before things are due.'],
      ]
  return (
    <section id="how" className="scroll-mt-20 bg-[#191927] py-24 text-white sm:py-28">
      <div className={container}>
        <div className="reveal flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[40rem]">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-indigo-300">How it works</p>
            <h2 className="mt-3 text-[2.1rem] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[2.7rem]">Up and running before your next class</h2>
          </div>
          <div role="tablist" className="inline-flex rounded-xl bg-white/[0.07] p-1 ring-1 ring-inset ring-white/10">
            {(['teacher', 'student'] as const).map((w) => (
              <button
                key={w}
                role="tab"
                aria-selected={who === w}
                onClick={() => setWho(w)}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${who === w ? 'bg-white text-slate-900' : 'text-white/70 hover:text-white'}`}
              >
                For {w}s
              </button>
            ))}
          </div>
        </div>
        <ol key={who} className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([t, d], i) => (
            <li key={t} className="rise relative rounded-[22px] border border-white/10 bg-white/[0.04] p-6" style={{ ['--i' as string]: i }}>
              <span className="font-mono text-sm text-indigo-300">0{i + 1}</span>
              <h3 className="mt-4 text-lg font-semibold">{t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-white/65">{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

// ---------- Features ----------

function Features() {
  const items: [LucideIcon, string, string][] = [
    [Presentation, 'Your own teacher page', 'A clean public page with your courses, schedule and contact details, in the colour you choose.'],
    [UserCheck, 'Request-to-join approvals', 'Only the students you approve get in, and once accepted they stay in the course.'],
    [Bell, 'Instant notifications', 'New assignments, moved deadlines, grades and reminders reach students automatically.'],
    [History, 'Deadline history', 'Every change keeps the old date, the new date, who changed it and why.'],
    [FileCheck2, 'Submissions and grading', 'File and link submissions with your own rules, late work flagged, marks and feedback returned.'],
    [CalendarClock, 'One calendar for students', 'Deadlines from every course and every teacher together, so students plan their whole week.'],
    [Inbox, 'A dashboard that says what is next', 'Requests to approve and work to grade, each one a click away.'],
    [KeyRound, 'Private by default', 'Only your page is public. Deadlines, work, grades and student lists stay behind login.'],
  ]
  return (
    <section id="features" className="scroll-mt-20 py-24 sm:py-28">
      <div className={container}>
        <SectionHead kicker="Features" title="Everything a course needs, nothing it does not" sub="Simple enough to set up in an afternoon, complete enough to run a whole term." />
        <div className="mt-14 grid gap-px overflow-hidden rounded-[24px] border border-slate-200/80 bg-slate-200/70 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(([I, t, d]) => (
            <div key={t} className="reveal bg-white p-6 transition-colors hover:bg-indigo-50/40">
              <I size={22} className="text-indigo-600" />
              <h3 className="mt-4 font-semibold">{t}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------- Individual or institution ----------

function TwoWays() {
  return (
    <section className="pb-24 sm:pb-28">
      <div className={container}>
        <SectionHead kicker="Two ways to use it" title="On your own, or for your whole institution" />
        <div className="mt-14 grid gap-5 lg:grid-cols-2">
          <WayCard
            icon={Presentation}
            title="Individual teachers"
            text="For teachers and tutors who run their own courses. Your page, your students, your rules."
            points={['Your own public teacher page', 'Students join from your link', 'You approve every student', 'Assignments, deadlines and grading']}
          />
          <WayCard
            dark
            icon={Building2}
            title="Institutions"
            text="For schools, colleges and universities. One place for every teacher, course and student."
            points={['An institution code for sign-up', 'Your admins verify your teachers', 'See every course and student', 'Everything individual teachers get']}
          />
        </div>
      </div>
    </section>
  )
}

function WayCard({ icon: I, title, text, points, dark = false }: { icon: LucideIcon; title: string; text: string; points: string[]; dark?: boolean }) {
  return (
    <div className={`reveal relative overflow-hidden rounded-[26px] p-8 sm:p-10 ${dark ? 'bg-[#191927] text-white' : 'border border-slate-200/80 bg-white'}`}>
      {dark && <div aria-hidden="true" className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,rgba(134,118,228,.4),transparent)]" />}
      <span className={`relative flex h-12 w-12 items-center justify-center rounded-2xl ${dark ? 'bg-white/10 text-indigo-200' : 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100'}`}><I size={22} /></span>
      <h3 className="relative mt-6 text-2xl font-semibold">{title}</h3>
      <p className={`relative mt-2 max-w-[30rem] leading-relaxed ${dark ? 'text-white/65' : 'text-slate-600'}`}>{text}</p>
      <ul className="relative mt-6 grid gap-3 sm:grid-cols-2">
        {points.map((p) => (
          <li key={p} className="flex items-start gap-2.5 text-[15px]">
            <Check size={17} className={`mt-0.5 shrink-0 ${dark ? 'text-indigo-300' : 'text-emerald-600'}`} /> {p}
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------- Pricing ----------

type Billing = 'monthly' | 'yearly'

const PLANS = [
  {
    id: 'individual',
    name: 'Individual teacher',
    blurb: 'For teachers and tutors running their own courses.',
    monthly: 10,
    yearly: 9,
    cta: 'Start as a teacher',
    to: '/register/teacher',
    features: [
      'Your own public teacher page',
      'Courses, assignments and deadlines',
      'Request-to-join student approvals',
      'Submissions, grading and feedback',
      'Deadline history and notifications',
      'Students join free',
    ],
  },
  {
    id: 'institution',
    name: 'Institution',
    blurb: 'For schools, colleges and universities.',
    monthly: 50,
    yearly: 40,
    cta: 'Register your institution',
    to: '/register/institution',
    featured: true,
    features: [
      'Everything in Individual, for your teachers',
      'Institution code for teachers and students',
      'Admin dashboard for the whole institution',
      'Your admins verify your own teachers',
      'Every course and student in one view',
      'Students join free',
    ],
  },
]

function Pricing() {
  const [billing, setBilling] = useState<Billing>('yearly')
  return (
    <section id="pricing" className="scroll-mt-20 border-t border-slate-200/70 bg-white/50 py-24 sm:py-28">
      <div className={container}>
        <SectionHead kicker="Pricing" title="Simple pricing. Students are always free." sub="One flat price per teacher or per institution. Pay monthly, or yearly and save." />

        <div className="reveal mt-10 flex justify-center">
          <div role="tablist" aria-label="Billing period" className="inline-flex items-center rounded-2xl bg-slate-100 p-1 ring-1 ring-inset ring-slate-200/70">
            {(['monthly', 'yearly'] as const).map((b) => (
              <button
                key={b}
                role="tab"
                aria-selected={billing === b}
                onClick={() => setBilling(b)}
                className={`flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold ${billing === b ? 'bg-white text-slate-900 shadow-[0_1px_3px_rgba(25,25,39,.12)]' : 'text-slate-500 hover:text-slate-800'}`}
              >
                {b === 'monthly' ? 'Monthly' : 'Yearly'}
                {b === 'yearly' && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700">Save up to 20%</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="mx-auto mt-12 grid max-w-[60rem] gap-6 md:grid-cols-2">
          {PLANS.map((p) => {
            const price = billing === 'monthly' ? p.monthly : p.yearly
            const save = Math.round((1 - p.yearly / p.monthly) * 100)
            const dark = !!p.featured
            return (
              <div
                key={p.id}
                className={`reveal relative flex flex-col overflow-hidden rounded-[28px] p-8 sm:p-9 ${
                  dark ? 'bg-[#191927] text-white shadow-[0_40px_80px_-40px_rgba(84,67,204,.6)]' : 'border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(25,25,39,.04)]'
                }`}
              >
                {dark && <div aria-hidden="true" className="absolute -right-20 -top-28 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,rgba(134,118,228,.45),transparent)]" />}
                <div className="relative flex items-center justify-between gap-3">
                  <h3 className="text-xl font-semibold">{p.name}</h3>
                  {dark && <span className="rounded-full bg-indigo-500/25 px-3 py-1 text-xs font-semibold text-indigo-100 ring-1 ring-inset ring-indigo-300/30">Best for teams</span>}
                </div>
                <p className={`relative mt-1.5 text-[15px] ${dark ? 'text-white/60' : 'text-slate-500'}`}>{p.blurb}</p>

                <div className="relative mt-8 flex items-end gap-2">
                  <span className="font-display text-[3.6rem] font-semibold leading-none tracking-[-0.04em] tnum">${price}</span>
                  <span className={`pb-2 text-[15px] ${dark ? 'text-white/60' : 'text-slate-500'}`}>/ month</span>
                </div>
                <p className={`relative mt-2 h-5 text-sm ${dark ? 'text-white/60' : 'text-slate-500'}`}>
                  {billing === 'yearly' ? (
                    <>
                      ${p.yearly * 12} billed yearly{' '}
                      <span className={`font-semibold ${dark ? 'text-emerald-300' : 'text-emerald-700'}`}>· save {save}% (${(p.monthly - p.yearly) * 12} a year)</span>
                    </>
                  ) : (
                    <>Billed monthly. Or ${p.yearly}/month billed yearly.</>
                  )}
                </p>

                <Link
                  to={p.to}
                  className={`tap relative mt-8 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[15px] font-semibold ${
                    dark ? 'bg-white text-slate-900 hover:bg-indigo-50' : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {p.cta} <ArrowRight size={17} />
                </Link>

                <ul className={`relative mt-8 space-y-3 border-t pt-7 text-[15px] ${dark ? 'border-white/10' : 'border-slate-100'}`}>
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${dark ? 'bg-indigo-400/20 text-indigo-200' : 'bg-emerald-50 text-emerald-600'}`}>
                        <Check size={13} strokeWidth={3} />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        <div className="reveal mx-auto mt-8 flex max-w-[60rem] flex-wrap items-center justify-center gap-x-8 gap-y-3 rounded-2xl border border-slate-200/80 bg-white px-6 py-4 text-sm text-slate-600">
          <span className="flex items-center gap-2"><GraduationCap size={17} className="text-indigo-600" /> <b className="text-slate-900">Students:</b> always free</span>
          <span className="flex items-center gap-2"><ShieldCheck size={17} className="text-indigo-600" /> Prices in US dollars</span>
          <span className="flex items-center gap-2"><RefreshCw size={17} className="text-indigo-600" /> Switch between monthly and yearly</span>
        </div>
      </div>
    </section>
  )
}

// ---------- FAQ ----------

const FAQS: [string, string][] = [
  ['Do students have to pay?', 'No. Students always join for free. Only teachers and institutions have a plan.'],
  ['How do students join my course?', 'Share your teacher page link. A student opens it, creates a free account and asks to join. You approve the request from your dashboard and they are in.'],
  ['What happens when I move a deadline?', 'Every enrolled student gets a notification straight away, and the change is kept in the deadline history with the old date, the new date and your reason.'],
  ['Can a student follow teachers from different places?', 'Yes. One student account can join courses from any number of teachers, and their dashboard and calendar show all of them together.'],
  ['What is the difference between Individual and Institution?', 'Individual is for one teacher running their own courses. Institution gives a school, college or university an institution code, its own admins who verify its teachers, and one view of every course and student.'],
  ['Is my students’ information public?', 'No. Only your teacher page and the courses you choose to list are public. Assignments, deadlines, submissions, grades and student lists are only visible after logging in.'],
]

function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 py-24 sm:py-28">
      <div className={`${container} grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]`}>
        <SectionHead center={false} kicker="FAQ" title="Questions, answered" sub="Anything else? Open the sample teacher page to see exactly what your students will see." />
        <div className="reveal divide-y divide-slate-200/80 rounded-[24px] border border-slate-200/80 bg-white">
          {FAQS.map(([q, a]) => (
            <details key={q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {q}
                <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 leading-relaxed text-slate-600">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------- Closing ----------

function FinalCta() {
  return (
    <section className="pb-24 sm:pb-28">
      <div className={container}>
        <div className="reveal relative overflow-hidden rounded-[32px] bg-[#191927] px-7 py-16 text-center text-white sm:px-12 sm:py-20">
          <div aria-hidden="true" className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(closest-side,rgba(134,118,228,.45),transparent)]" />
          <div aria-hidden="true" className="absolute -bottom-28 -right-16 h-80 w-80 rounded-full bg-[radial-gradient(closest-side,rgba(28,151,168,.3),transparent)]" />
          <h2 className="relative mx-auto max-w-[40rem] text-[2.2rem] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[3rem]">
            Give your students one place for every course
          </h2>
          <p className="relative mx-auto mt-4 max-w-[34rem] text-[17px] text-white/65">Set up your page today and share one link with your class.</p>
          <div className="relative mt-9 flex flex-wrap justify-center gap-3">
            <Link to="/register/teacher" className="tap inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-[15px] font-semibold text-slate-900 hover:bg-indigo-50">
              Start as a teacher <ArrowRight size={17} />
            </Link>
            <Link to="/register/institution" className="tap inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-[15px] font-semibold text-white hover:bg-white/10">
              <Building2 size={17} /> Register your institution
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="border-t border-slate-200/70">
      <div className={`${container} flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="flex items-center gap-2.5">
          <BrandMark size={28} />
          <span className="font-display font-semibold tracking-tight">CourseOne</span>
          <span className="ml-2 text-sm text-slate-500">From coursework to insight.</span>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600" aria-label="Footer">
          {NAV.map(([id, label]) => (
            <button key={id} onClick={() => scrollTo(id)} className="hover:text-slate-900">{label}</button>
          ))}
          <Link to="/t/wang-lin" className="hover:text-slate-900">Sample teacher page</Link>
          <Link to="/login" className="hover:text-slate-900">Log in</Link>
        </nav>
      </div>
      <p className={`${container} pb-8 text-xs text-slate-400`}>© {new Date().getFullYear()} CourseOne · Intelligent Software Engineering course project</p>
    </footer>
  )
}

