import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, CheckCircle2, Copy, GraduationCap, Presentation, ShieldCheck, Users } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Card, ErrorText, label, Pill, SectionTitle } from '../../components/ui'
import { formatDay, formatLongDate, greeting } from '../../lib/dates'
import { LoadingState } from '../Dashboard'
import { Avatar, InstructorActions } from './AdminUsers'
import { useAdminData } from './adminData'

function Tile({ icon: Icon, value, caption, sub, highlight }: {
  icon: typeof Users; value: number; caption: string; sub: string; highlight?: boolean
}) {
  return (
    <Card className={`!p-5 ${highlight ? '!border-orange-200 !bg-orange-50/60' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className={`text-sm font-semibold ${highlight ? 'text-orange-800' : 'text-slate-700'}`}>{caption}</div>
        <Icon size={18} className={highlight ? 'text-orange-500' : 'text-slate-400'} aria-hidden="true" />
      </div>
      <div className="tnum mt-3 font-display text-[2.4rem] font-semibold leading-none text-slate-900">{value}</div>
      <div className="mt-2 truncate text-xs text-slate-500">{sub}</div>
    </Card>
  )
}

/** Institution admin: share the institution code, verify the institution's teachers, see its courses. */
export default function InstitutionDashboard() {
  const { profile } = useAuth()
  const { institution: s, people, error, loading, reload } = useAdminData('institution')
  const [copied, setCopied] = useState(false)

  if (loading) return <LoadingState />
  // Teacher profiles are readable platform-wide, so keep only this institution's own.
  const pending = people.filter((p) => p.role === 'instructor' && p.status === 'pending' && !!p.institution_id && p.institution_id === profile?.institution_id)

  async function copyCode() {
    if (!s) return
    try {
      await navigator.clipboard.writeText(s.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // clipboard blocked; the code is visible
    }
  }

  return (
    <>
      <div className="rise mb-7">
        <p className={`${label} mb-1.5`}>{formatLongDate()} · {s?.name}</p>
        <h1 className="text-[2rem] font-semibold leading-tight tracking-tight text-slate-900">
          {greeting()}, {profile?.full_name || 'Admin'}
        </h1>
        <p className="mt-1.5 text-[15px] text-slate-600">
          {pending.length > 0
            ? `${pending.length} ${pending.length === 1 ? 'teacher is' : 'teachers are'} waiting for you to verify them.`
            : 'All your teachers are verified.'}
        </p>
      </div>
      <ErrorText message={error} />

      {s && (
        <>
          <Card className="rise mb-4 flex flex-wrap items-center gap-5 !border-indigo-200 !bg-indigo-50/50" style={{ ['--i' as string]: 1 }}>
            <div className="min-w-[14rem] flex-1">
              <h2 className="font-semibold">Institution code</h2>
              <p className="text-sm text-slate-600">
                Share it with your teachers and students. They choose "Institution" on the sign-up page and enter it to join {s.name}.
              </p>
            </div>
            <code className="rounded-xl bg-white px-4 py-2 font-mono text-xl font-semibold tracking-[0.2em] text-slate-900 ring-1 ring-inset ring-indigo-200">
              {s.code}
            </code>
            <button
              onClick={copyCode}
              className="tap rounded-lg p-2.5 text-slate-500 ring-1 ring-inset ring-slate-200 hover:bg-white hover:text-slate-900"
              aria-label={copied ? 'Copied' : 'Copy institution code'}
              title="Copy code"
            >
              {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
            </button>
          </Card>

          <div className="rise grid grid-cols-2 gap-4 lg:grid-cols-4" style={{ ['--i' as string]: 2 }}>
            <Tile icon={Presentation} value={s.teachers} caption="Teachers" sub="Verified and active" />
            <Tile icon={ShieldCheck} value={s.pending} caption="Awaiting verification" sub={s.pending ? 'Review below' : 'Nothing to review'} highlight={s.pending > 0} />
            <Tile icon={GraduationCap} value={s.students} caption="Students" sub={`${s.enrollments} course ${s.enrollments === 1 ? "enrollment" : "enrollments"}`} />
            <Tile icon={BookOpen} value={s.courses} caption="Active courses" sub={`${s.assignments} assignments`} />
          </div>
        </>
      )}

      <section className="rise mt-8" style={{ ['--i' as string]: 3 }}>
        <SectionTitle
          aside={<Link to="/people" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:text-indigo-800">All people <ArrowRight size={14} aria-hidden="true" /></Link>}
        >
          Teachers to verify
        </SectionTitle>
        <Card className="!p-0 overflow-hidden">
          {pending.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <CheckCircle2 size={22} className="text-emerald-500" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-slate-800">All caught up</p>
              <p className="text-sm text-slate-500">Teachers who sign up with your code appear here.</p>
            </div>
          ) : (
            <ul>
              {pending.map((p) => (
                <li key={p.id} className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 last:border-b-0 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={p.full_name || p.email} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-900">{p.full_name || 'No name'}</div>
                      <div className="truncate text-sm text-slate-500">{p.email} · signed up {p.created_at ? formatDay(p.created_at) : ''}</div>
                    </div>
                  </div>
                  <InstructorActions p={p} onDone={reload} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      {s && (
        <section className="rise mt-8" style={{ ['--i' as string]: 4 }}>
          <SectionTitle aside={<span className="font-mono text-xs text-slate-500">{s.course_list.length} total</span>}>Courses</SectionTitle>
          <Card className="!p-0 overflow-hidden">
            {s.course_list.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-500">Your teachers have not created any courses yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[36rem] text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/70 font-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                    <tr>
                      <th scope="col" className="px-6 py-2.5 font-medium">Course</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Teacher</th>
                      <th scope="col" className="px-4 py-2.5 text-right font-medium"><Users size={13} className="mr-1 inline" aria-hidden="true" />Students</th>
                      <th scope="col" className="px-4 py-2.5 text-right font-medium">Assignments</th>
                      <th scope="col" className="px-6 py-2.5 text-right font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.course_list.map((c) => (
                      <tr key={c.id} className="border-b border-slate-100 last:border-b-0">
                        <td className="px-6 py-3.5">
                          <div className="font-semibold text-slate-900">{c.name}</div>
                          <div className="font-mono text-[11px] text-slate-500">{c.course_code}</div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">{c.instructor}</td>
                        <td className="tnum px-4 py-3.5 text-right font-medium text-slate-900">{c.students}</td>
                        <td className="tnum px-4 py-3.5 text-right font-medium text-slate-900">{c.assignments}</td>
                        <td className="px-6 py-3.5 text-right">{c.archived ? <Pill tone="neutral">Archived</Pill> : <Pill tone="completed">Active</Pill>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </section>
      )}
    </>
  )
}
