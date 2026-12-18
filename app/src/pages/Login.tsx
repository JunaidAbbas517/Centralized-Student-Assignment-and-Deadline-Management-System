import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowUpRight, Building2, CheckCircle2, Eye, EyeOff, GraduationCap, Presentation, ShieldCheck, UserPlus, type LucideIcon,
} from 'lucide-react'
import { expectSpace, useAuth } from '../auth/AuthContext'
import type { Space } from '../lib/spaces'
import { appUrl, isDemo, supabase } from '../lib/supabase'
import { Environment } from '../components/Layout'
import { BrandMark, btn, ErrorText, input, label, Segmented } from '../components/ui'

/** A small drawn version of the dashboard ribbon, used as the login artwork. */
function RibbonArt() {
  const pins = [
    { x: 14, c: '#8676e4', done: true },
    { x: 31, c: '#2e9d72' },
    { x: 43, c: '#3d63dd' },
    { x: 86, c: '#e0693b' },
  ]
  return (
    <svg viewBox="0 0 100 40" className="w-full" aria-hidden="true">
      {Array.from({ length: 15 }, (_, i) => (
        <line key={i} x1={i * 7.1 + 1} x2={i * 7.1 + 1} y1="2" y2="30" stroke="white" strokeOpacity=".06" strokeWidth=".2" />
      ))}
      <line x1="0" x2="100" y1="20" y2="20" stroke="white" strokeOpacity=".18" strokeWidth=".4" />
      <line x1="0" x2="24" y1="20" y2="20" stroke="white" strokeOpacity=".5" strokeWidth=".4" />
      <line x1="24" x2="24" y1="2" y2="30" stroke="#a99eee" strokeWidth=".3" />
      <path d="M 64 20 C 64 34, 86 34, 86 20" fill="none" stroke="#e0693b" strokeWidth=".5" strokeDasharray="1.2 1.2" strokeLinecap="round" />
      <circle cx="64" cy="20" r="1.3" fill="#191927" stroke="#e0693b" strokeWidth=".35" strokeDasharray=".6 .5" />
      {pins.map((p) => (
        <circle key={p.x} cx={p.x} cy="20" r="1.5" fill={p.done ? '#6b6b80' : p.c} stroke="#191927" strokeWidth=".6" />
      ))}
      <circle cx="24" cy="20" r="1.2" fill="#a99eee" />
    </svg>
  )
}

type Mode = 'login' | 'signup' | 'forgot'
type Person = 'student' | 'instructor'

/** One-click test logins: always in demo mode, and on a real build when VITE_SHOW_TEST_ACCOUNTS=true. */
const SHOW_TEST_ACCOUNTS = import.meta.env.VITE_SHOW_TEST_ACCOUNTS === 'true'
const TEST_PASSWORD = isDemo ? 'demo' : 'Test@123'
const mail = (name: string) => (isDemo ? `${name}@demo.edu` : `${name}@gmail.com`)
const TEST_ACCOUNTS: Record<Space, [string, string, LucideIcon, string][]> = {
  individual: [
    ['Student', isDemo ? 'student@demo.edu' : 'student@gmail.com', GraduationCap, 'Alex Chen'],
    ['New student', mail('newstudent'), UserPlus, 'Sam Lee · no courses'],
    ['Teacher', isDemo ? 'instructor@demo.edu' : 'teacher@gmail.com', Presentation, 'Dr. Wang Lin'],
  ],
  institution: [
    ['Student', mail('unistudent'), GraduationCap, 'Lina Park · 4 courses'],
    ['Student 1', mail('unistudent1'), GraduationCap, 'Aisha Khan · 4 courses'],
    ['Student 2', mail('unistudent2'), GraduationCap, 'Ben Carter · 3 courses'],
    ['Student 3', mail('unistudent3'), GraduationCap, 'Sofia Rossi · 4 courses'],
    ['Teacher', mail('uniteacher'), Presentation, 'Prof. David Okafor'],
    ['Teacher 2', mail('uniteacher2'), Presentation, 'Dr. Sana Ahmed'],
    ['Teacher 3', mail('uniteacher3'), Presentation, 'Prof. Daniel Kim'],
  ],
  admin: [
    ['Institution admin', mail('uniadmin'), Building2, 'Riverside University'],
    ['Platform admin', isDemo ? 'admin@demo.edu' : 'admin@gmail.com', ShieldCheck, 'Site Admin'],
  ],
}
/** The sample teacher page created by the seed data. */
const SAMPLE_PAGE = 'wang-lin'

const TABS: { value: Space; label: string }[] = [
  { value: 'individual', label: 'Individual' },
  { value: 'institution', label: 'Institution' },
  { value: 'admin', label: 'Admin' },
]

const TITLE: Record<Mode, string> = { login: 'Welcome back', signup: 'Create your account', forgot: 'Reset your password' }

const HINT: Record<Exclude<Mode, 'forgot'>, Record<Space, string>> = {
  login: {
    individual: 'Independent teachers and their students.',
    institution: 'Teachers and students of a school, college or university.',
    admin: 'Manage your institution: teachers, students and courses.',
  },
  signup: {
    individual: 'Teach on your own, or join an independent teacher.',
    institution: 'Use the institution code your school gave you.',
    admin: 'Register your institution. We review it before it goes live.',
  },
}

const CTA: Record<Mode, string> = { login: 'Log in', signup: 'Create account', forgot: 'Send reset link' }

/** Supabase reports expired or invalid email links in the URL (?error_description=…). */
function linkError(): string | null {
  try {
    const q = new URLSearchParams(window.location.search)
    const h = new URLSearchParams(window.location.hash.replace(/^#\/?/, ''))
    const msg = q.get('error_description') ?? h.get('error_description')
    return msg ? `${msg.replace(/\+/g, ' ')}. Request a new link below.` : null
  } catch {
    return null
  }
}

function friendly(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'That email and password do not match an account.'
  if (/email not confirmed/i.test(message)) return 'Confirm your email first. Check your inbox for the link.'
  if (/rate limit/i.test(message)) return 'Too many attempts. Wait a minute and try again.'
  if (/already registered|already been registered/i.test(message)) return 'This email already has an account. Log in instead.'
  if (/database error saving new user/i.test(message)) return 'We could not create the account. Check the institution code and try again.'
  return message
}

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="space-y-1.5 rounded-xl bg-indigo-50/70 px-4 py-3 text-xs leading-relaxed text-slate-700 ring-1 ring-inset ring-indigo-100">
      {items.map((t, i) => (
        <li key={t}><strong>{i + 1}.</strong> {t}</li>
      ))}
    </ol>
  )
}

/** Institution code with a live check that shows the institution's name. */
function CodeField({ code, setCode, found, setFound }: {
  code: string; setCode: (v: string) => void; found: string | null | undefined; setFound: (v: string | null | undefined) => void
}) {
  useEffect(() => {
    const c = code.trim()
    if (c.length < 6) {
      setFound(undefined)
      return
    }
    let cancelled = false
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc('lookup_institution', { p_code: c })
      if (!cancelled) setFound((data as { name: string } | null)?.name ?? null)
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [code, setFound])

  return (
    <label className="block text-sm font-medium text-slate-700">Institution code
      <input
        className={`${input} mt-1.5 font-mono uppercase tracking-widest`}
        placeholder="RIVER26A"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        required
      />
      <span className="mt-1 block text-xs">
        {found ? (
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><CheckCircle2 size={13} aria-hidden="true" /> {found}</span>
        ) : found === null ? (
          <span className="text-rose-700">No active institution has this code. Check it with your school.</span>
        ) : (
          <span className="font-normal text-slate-500">Your school, college or university gives you this code.</span>
        )}
      </span>
    </label>
  )
}

// The form remounts while a login is checked; keep what the user picked across that.
const remembered: { space: Space; email: string } = { space: 'individual', email: '' }

export default function Login() {
  const { loginError, clearLoginError } = useAuth()
  const { pathname } = useLocation()
  // #/register/teacher opens individual teacher sign-up; #/register/institution opens institution registration.
  const route = pathname === '/register/teacher' ? 'teacher' : pathname === '/register/institution' ? 'institution' : null
  const [mode, setMode] = useState<Mode>(route ? 'signup' : 'login')
  const [space, setSpace] = useState<Space>(route === 'institution' ? 'admin' : route === 'teacher' ? 'individual' : remembered.space)
  const [person, setPerson] = useState<Person>(route === 'teacher' ? 'instructor' : 'student')
  const [email, setEmail] = useState(remembered.email)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fullName, setFullName] = useState('')
  const [code, setCode] = useState('')
  const [found, setFound] = useState<string | null | undefined>(undefined)
  const [institutionName, setInstitutionName] = useState('')
  const [error, setError] = useState<string | null>(() => linkError())
  const shownError = error ?? loginError
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function reset() {
    setError(null)
    setInfo(null)
    clearLoginError()
  }

  function switchMode(next: Mode) {
    setMode(next)
    reset()
  }

  function pickSpace(next: Space) {
    setSpace(next)
    remembered.space = next
    reset()
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    reset()
    remembered.email = email
    if (mode === 'login') {
      expectSpace(space)
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(friendly(error.message))
    } else if (mode === 'signup') {
      if (space === 'institution' && !found) {
        setBusy(false)
        return setError('Enter a valid institution code first.')
      }
      const data: Record<string, string> =
        space === 'admin'
          ? { full_name: fullName.trim(), requested_role: 'institution_admin', institution_name: institutionName.trim() }
          : { full_name: fullName.trim(), requested_role: person, ...(space === 'institution' ? { institution_code: code.trim() } : {}) }
      const res = await supabase.auth.signUp({ email, password, options: { data, emailRedirectTo: appUrl() } })
      if (res.error) setError(friendly(res.error.message))
      else if (res.data.session) expectSpace(space)
      else {
        setInfo(`Account created. We sent a confirmation link to ${email}. Open it in this browser to finish.`)
        setPassword('')
      }
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: appUrl('?reset=1') })
      if (error) setError(friendly(error.message))
      // Same message whether or not the account exists, so emails cannot be probed.
      else setInfo(`If ${email} has an account, a reset link is on its way. Open it in this browser.`)
    }
    setBusy(false)
  }

  const steps =
    mode !== 'signup'
      ? null
      : space === 'admin'
        ? ['Register your institution and its first admin here.', 'We review the institution and approve it.', 'You get an institution code to share with your teachers and students.', 'You approve your teachers; they build their pages and courses.']
        : space === 'institution' && person === 'instructor'
          ? ['Create your teacher account with your institution code.', "Your institution's admin approves you.", 'Open My page to add your courses and build your page.']
          : space === 'individual' && person === 'instructor'
            ? ['Create your teacher account here.', 'We verify it (you see the status when you log in).', 'Open My page to build your public page and add your courses.', 'Share your link. Students request to join and you approve them.']
            : null

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <Environment />

      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-[#191927] p-12 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:self-start xl:p-16 2xl:px-24">
        <div aria-hidden="true" className="absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(closest-side,rgba(134,118,228,.35),transparent)]" />
        <div aria-hidden="true" className="absolute -bottom-48 -left-24 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(closest-side,rgba(28,151,168,.18),transparent)]" />
        <Link to="/" className="relative flex w-full items-center gap-3 2xl:mx-auto 2xl:max-w-2xl" aria-label="DeadlineHub home">
          <BrandMark />
          <span className="font-display text-lg font-semibold tracking-tight">DeadlineHub</span>
        </Link>
        <div className="relative my-auto w-full max-w-lg py-8 2xl:mx-auto 2xl:max-w-2xl">
          <p className="rise font-mono text-[11px] uppercase tracking-[0.12em] text-indigo-300">For individual teachers and institutions</p>
          <h1 className="rise mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.035em] xl:text-[3.1rem] 2xl:text-[4rem]" style={{ ['--i' as string]: 1 }}>
            Every deadline in one place. Every change on the record.
          </h1>
          <p className="rise mt-5 max-w-[46ch] text-[15px] leading-relaxed text-slate-300 2xl:text-lg" style={{ ['--i' as string]: 2 }}>
            Instructors publish once. When a date moves, every enrolled student sees the new one, and the old one stays in the history.
          </p>
          <div className="rise mt-10 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur [@media(max-height:760px)]:hidden" style={{ ['--i' as string]: 3 }}>
            <div className="mb-2 flex justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-slate-400">
              <span>The next two weeks</span>
              <span className="text-orange-300">Moved +4 days</span>
            </div>
            <RibbonArt />
          </div>
        </div>
        <p className="relative w-full text-xs text-slate-500 2xl:mx-auto 2xl:max-w-2xl">Intelligent Software Engineering · Course project</p>
      </section>

      {/* Form */}
      <section className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="rise w-full max-w-[25rem] 2xl:max-w-[28rem]">
          <Link to="/" className="mb-8 flex w-fit items-center gap-3 lg:hidden" aria-label="DeadlineHub home">
            <BrandMark />
            <span className="font-display text-lg font-semibold tracking-tight">DeadlineHub</span>
          </Link>
          <h2 className="text-[1.9rem] font-semibold leading-tight tracking-tight">
            {mode === 'signup' && space === 'admin' ? 'Register your institution' : TITLE[mode]}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            {mode === 'forgot' ? 'We will email you a link to choose a new one.' : HINT[mode][space]}
          </p>

          {mode !== 'forgot' && (
            <div className="mt-7">
              <p className={`${label} mb-2`}>{mode === 'login' ? 'Log in to' : 'Sign up as'}</p>
              <Segmented<Space> value={space} onChange={pickSpace} options={TABS} />
            </div>
          )}

          <form onSubmit={submit} className={`${mode === 'forgot' ? 'mt-8' : 'mt-5'} space-y-4`}>
            {mode === 'signup' && space === 'institution' && (
              <CodeField code={code} setCode={setCode} found={found} setFound={setFound} />
            )}
            {mode === 'signup' && space !== 'admin' && (
              <div>
                <p className="text-sm font-medium text-slate-700">I am</p>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {([['student', 'A student', GraduationCap], ['instructor', 'A teacher', Presentation]] as const).map(([v, text, Icon]) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={person === v}
                      onClick={() => setPerson(v)}
                      className={`tap flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                        person === v ? 'border-indigo-500 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-100' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <Icon size={16} aria-hidden="true" /> {text}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {mode === 'signup' && space === 'admin' && (
              <label className="block text-sm font-medium text-slate-700">Institution name
                <input className={`${input} mt-1.5`} placeholder="Riverside University" value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} minLength={2} maxLength={120} required />
              </label>
            )}
            {mode === 'signup' && (
              <label className="block text-sm font-medium text-slate-700">{space === 'admin' ? 'Your full name' : 'Full name'}
                <input className={`${input} mt-1.5`} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </label>
            )}
            <label className="block text-sm font-medium text-slate-700">{mode === 'signup' && space === 'admin' ? 'Your work email' : 'Email'}
              <input className={`${input} mt-1.5`} type="email" autoComplete="email" placeholder="you@university.edu" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            {mode !== 'forgot' && (
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor="password" className="text-sm font-medium text-slate-700">Password</label>
                  {mode === 'login' && (
                    <button type="button" className="text-xs font-medium text-indigo-700 hover:text-indigo-800" onClick={() => switchMode('forgot')}>
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    className={`${input} pr-12`}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={mode === 'signup' ? 8 : undefined}
                    placeholder={mode === 'signup' ? 'At least 8 characters' : ''}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="tap absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-slate-400 hover:text-slate-700 focus-visible:text-indigo-600"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              </div>
            )}
            {steps && <Steps items={steps} />}
            <ErrorText message={shownError} />
            {info && <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">{info}</p>}
            <button className={`${btn} w-full !py-2.5`} disabled={busy}>
              {busy ? 'One moment…' : mode === 'signup' && space === 'admin' ? 'Register institution' : CTA[mode]}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            {mode === 'login' ? 'New here?' : mode === 'signup' ? 'Already have an account?' : 'Remembered it?'}{' '}
            <button className="font-semibold text-indigo-700 hover:text-indigo-800" onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}>
              {mode === 'login' ? (space === 'admin' ? 'Register your institution' : 'Create an account') : 'Log in'}
            </button>
          </p>

          {(isDemo || SHOW_TEST_ACCOUNTS) && mode === 'login' && (
            <div className="mt-10">
              <div className="mb-3 flex items-center gap-3">
                <span className="h-px flex-1 bg-slate-200" />
                <span className={label}>{isDemo ? 'Design preview' : 'Test accounts'}</span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {TEST_ACCOUNTS[space].map(([testLabel, testEmail, Icon, who]) => (
                  <button
                    key={testEmail}
                    type="button"
                    disabled={busy}
                    title={testEmail}
                    className="tap group rounded-2xl border border-slate-200 bg-white/80 p-3.5 text-left hover:border-indigo-200 hover:bg-white hover:shadow-[0_8px_24px_-14px_rgba(84,67,204,.45)] disabled:opacity-60"
                    onClick={async () => {
                      setEmail(testEmail)
                      reset()
                      expectSpace(space)
                      setBusy(true)
                      const { error } = await supabase.auth.signInWithPassword({ email: testEmail, password: TEST_PASSWORD })
                      setBusy(false)
                      if (error) setError(friendly(error.message))
                    }}
                  >
                    <Icon size={18} className="text-slate-400 group-hover:text-indigo-600" aria-hidden="true" />
                    <div className="mt-2 text-sm font-semibold text-slate-900">{testLabel}</div>
                    <div className="truncate text-xs text-slate-500">{who}</div>
                  </button>
                ))}
              </div>
              {!isDemo && <p className="mt-2.5 text-center font-mono text-[11px] text-slate-500">Password for all test accounts: {TEST_PASSWORD}</p>}
              {space === 'individual' && (
                <Link
                  to={`/t/${SAMPLE_PAGE}`}
                  className="tap mt-3 flex items-center justify-between rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/60 px-4 py-3 text-sm hover:bg-indigo-50"
                >
                  <span>
                    <span className="block font-semibold text-indigo-800">Open a sample teacher page</span>
                    <span className="text-xs text-slate-500">See what students see before they join</span>
                  </span>
                  <ArrowUpRight size={18} className="text-indigo-600" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
