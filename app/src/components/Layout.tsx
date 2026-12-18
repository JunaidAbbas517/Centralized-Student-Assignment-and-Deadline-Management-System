import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Bell, BookOpen, Building2, CalendarDays, FileText, Globe, History, LayoutGrid, LogOut, ShieldCheck, Users, type LucideIcon,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { roleLabel } from '../lib/spaces'
import { supabase } from '../lib/supabase'
import { BrandMark, label, registerCourses } from './ui'

interface Item {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  studentOnly?: boolean
  instructorOnly?: boolean
  badge?: 'unread' | 'pending' | 'requests' | 'institutions'
}

const ITEMS: Item[] = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid, end: true },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/courses', label: 'Courses', icon: BookOpen },
  { to: '/assignments', label: 'Assignments', icon: FileText },
  { to: '/notifications', label: 'Notifications', icon: Bell, studentOnly: true, badge: 'unread' },
  { to: '/history', label: 'Deadline history', icon: History },
  { to: '/my-page', label: 'My page', icon: Globe, instructorOnly: true, badge: 'requests' },
]

const ADMIN_ITEMS: Item[] = [
  { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/institutions', label: 'Institutions', icon: Building2, badge: 'institutions' },
  { to: '/instructors', label: 'Verify teachers', icon: ShieldCheck, badge: 'pending' },
  { to: '/users', label: 'All users', icon: Users },
]

const INSTITUTION_ITEMS: Item[] = [
  { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/teachers', label: 'Verify teachers', icon: ShieldCheck, badge: 'pending' },
  { to: '/people', label: 'Teachers and students', icon: Users },
]

function initials(name: string): string {
  return name.split(/\s+/).filter((p) => p && !p.endsWith('.')).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?'
}

/** The fixed background environment: two slow glows and a whisper of grain. */
export function Environment() {
  useEffect(() => {
    const onVis = () => document.body.classList.toggle('paused', document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])
  return (
    <div className="env" aria-hidden="true">
      <div className="env-grain" />
    </div>
  )
}

export default function Layout() {
  const { profile, session } = useAuth()
  const { pathname } = useLocation()
  const [unread, setUnread] = useState(0)
  const [courseCount, setCourseCount] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [institutionCount, setInstitutionCount] = useState(0)
  const [institutionName, setInstitutionName] = useState('')
  // Course colours are fixed here, before any page renders, so they match everywhere.
  const [ready, setReady] = useState(false)
  const isStudent = profile?.role === 'student'
  const isPlatformAdmin = profile?.role === 'admin'
  const isInstitutionAdmin = profile?.role === 'institution_admin'
  const isAdmin = isPlatformAdmin || isInstitutionAdmin

  useEffect(() => {
    if (!session) return
    let cancelled = false
    // In-app reminders: the database creates one per open assignment due within 48 hours.
    let remindersDone = !isStudent
    const load = async () => {
      if (!remindersDone) {
        remindersDone = true
        await supabase.rpc('generate_my_reminders')
      }
      if (isAdmin) {
        // The platform admin verifies individual teachers; an institution admin verifies their own institution's.
        let q = supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'instructor').eq('status', 'pending')
        q = isPlatformAdmin ? q.is('institution_id', null) : q.eq('institution_id', profile?.institution_id ?? '00000000-0000-0000-0000-000000000000')
        const p = await q
        const i = isPlatformAdmin
          ? await supabase.from('institutions').select('id', { count: 'exact', head: true }).eq('status', 'pending')
          : await supabase.from('institutions').select('name').maybeSingle()
        if (cancelled) return
        setPendingCount(p.count ?? 0)
        if (isPlatformAdmin) setInstitutionCount(i.count ?? 0)
        else setInstitutionName((i.data as { name: string } | null)?.name ?? '')
        setReady(true)
        return
      }
      const n = isStudent
        ? await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false)
        : await supabase.from('join_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending')
      const c = await supabase.from('courses').select('id, course_code')
      if (cancelled) return
      setUnread(n.count ?? 0)
      const list = (c.data ?? []) as { id: string; course_code: string }[]
      registerCourses([...list].sort((x, y) => x.course_code.localeCompare(y.course_code)).map((x) => x.id))
      setCourseCount(list.length)
      setReady(true)
    }
    void load()
    const timer = setInterval(load, 30000)
    window.addEventListener('notifications-changed', load)
    window.addEventListener('admin-changed', load)
    window.addEventListener('requests-changed', load)
    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener('notifications-changed', load)
      window.removeEventListener('admin-changed', load)
      window.removeEventListener('requests-changed', load)
    }
  }, [session, isStudent, isAdmin, isPlatformAdmin])

  const items = isPlatformAdmin
    ? ADMIN_ITEMS
    : isInstitutionAdmin
      ? INSTITUTION_ITEMS
    : ITEMS.filter((i) => (!i.studentOnly || isStudent) && (!i.instructorOnly || profile?.role === 'instructor'))
  // `unread` holds unread notifications for students and pending join requests for instructors.
  const badgeFor = (i: Item) =>
    i.badge === 'unread' || i.badge === 'requests' ? unread : i.badge === 'pending' ? pendingCount : i.badge === 'institutions' ? institutionCount : 0
  const name = profile?.full_name || profile?.email || ''
  const role = profile ? roleLabel(profile) : ''
  const workspace = isPlatformAdmin ? 'Platform admin' : isInstitutionAdmin ? institutionName || 'Institution admin' : `${role} workspace`

  return (
    <div className="min-h-screen text-slate-900 xl:flex">
      <Environment />
      <a href="#main" className="skip-link" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>
        Skip to content
      </a>

      {/* Desktop sidebar: only from 1280px, so pages get the full width on tablets and small laptops. */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200/70 bg-white/55 px-4 py-5 backdrop-blur-xl xl:sticky xl:top-0 xl:flex xl:h-screen">
        <div className="flex items-center gap-3 px-2">
          <BrandMark />
          <div>
            <div className="font-display text-[17px] font-semibold leading-tight tracking-tight">DeadlineHub</div>
            <div className="truncate text-xs text-slate-500">{workspace}</div>
          </div>
        </div>

        <p className={`${label} mt-9 mb-2 px-3`}>Workspace</p>
        <nav className="flex flex-col gap-0.5" aria-label="Main">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(25,25,39,.06),0_4px_12px_-6px_rgba(25,25,39,.12)] ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={`absolute -left-4 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-indigo-600 transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-0'}`}
                  />
                  <item.icon size={18} className={isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'} />
                  {item.label}
                  {badgeFor(item) > 0 && (
                    <span className="ml-auto rounded-full bg-indigo-600 px-2 py-0.5 font-mono text-[10px] font-medium text-white">{badgeFor(item)}</span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto flex items-center gap-1 rounded-2xl border border-slate-200/80 bg-white/80 p-1.5">
          <NavLink
            to="/account"
            title="Your account"
            className={({ isActive }) =>
              `flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 hover:bg-slate-50 ${isActive ? 'bg-slate-50' : ''}`
            }
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-indigo-200 text-[13px] font-semibold text-indigo-800">
              {initials(name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{name}</div>
              <div className="truncate text-xs text-slate-500">
                {isAdmin ? role : `${role} · ${courseCount} ${courseCount === 1 ? 'course' : 'courses'}`}
              </div>
            </div>
          </NavLink>
          <button
            aria-label="Log out"
            title="Log out"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            onClick={() => { window.location.hash = '#/login'; void supabase.auth.signOut() }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Top bar for phones, tablets and small laptops */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl xl:hidden">
        <div className="mx-auto flex max-w-[76rem] items-center gap-2.5 px-4 pt-3 sm:px-6 md:px-10">
          <BrandMark size={30} />
          <div className="min-w-0">
            <div className="font-display font-semibold leading-tight tracking-tight">DeadlineHub</div>
            <div className="hidden truncate text-xs text-slate-500 sm:block">{workspace}</div>
          </div>
          <NavLink
            to="/account"
            aria-label="Your account"
            className="tap ml-auto flex min-w-0 items-center gap-2 rounded-xl p-1 sm:pr-2.5 hover:bg-slate-100"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-indigo-200 text-[12px] font-semibold text-indigo-800">
              {initials(name)}
            </span>
            <span className="hidden min-w-0 text-left sm:block">
              <span className="block max-w-[14rem] truncate text-sm font-semibold text-slate-800">{name}</span>
              <span className="block text-xs text-slate-500">{role}</span>
            </span>
          </NavLink>
          <button aria-label="Log out" className="tap rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => { window.location.hash = '#/login'; void supabase.auth.signOut() }}>
            <LogOut size={18} />
          </button>
        </div>
        <nav className="scroll-thin mx-auto flex max-w-[76rem] gap-1 overflow-x-auto px-3 py-2 sm:px-5 md:px-9" aria-label="Main">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `tap flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium ${
                  isActive ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`
              }
            >
              <item.icon size={16} />
              {item.label}
              {badgeFor(item) > 0 && (
                <span className="rounded-full bg-indigo-600 px-1.5 font-mono text-[10px] text-white">{badgeFor(item)}</span>
              )}
            </NavLink>
          ))}
        </nav>
      </header>

      <main id="main" tabIndex={-1} className="min-w-0 flex-1 px-4 py-7 outline-none sm:px-6 md:px-10 md:py-9">
        {/* Re-key on route so each page plays its entrance. */}
        <div key={pathname} className="mx-auto max-w-[76rem] min-[1700px]:max-w-[88rem]">
          {ready ? <Outlet /> : null}
        </div>
      </main>
    </div>
  )
}
