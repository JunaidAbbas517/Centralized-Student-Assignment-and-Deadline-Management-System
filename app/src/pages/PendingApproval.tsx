import { Clock, ShieldX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { Environment } from '../components/Layout'
import { BrandMark, btn, btnGhost, Card } from '../components/ui'
import { supabase } from '../lib/supabase'

/** Shown to instructors whose account an admin has not approved (or has rejected). */
export default function PendingApproval() {
  const { profile, refreshProfile } = useAuth()
  const [checking, setChecking] = useState(false)
  const rejected = profile?.status === 'rejected'
  const Icon = rejected ? ShieldX : Clock
  const isInstitutionAdmin = profile?.role === 'institution_admin'
  const [institution, setInstitution] = useState<string | null>(null)

  useEffect(() => {
    if (!profile?.institution_id) return
    let cancelled = false
    void supabase.from('institutions').select('name').maybeSingle().then(({ data }) => {
      if (!cancelled) setInstitution((data as { name: string } | null)?.name ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [profile?.institution_id])

  // Who approves this account: the platform for institutions and individual teachers,
  // the institution's own admin for its teachers.
  const approver = isInstitutionAdmin || !profile?.institution_id ? 'The DeadlineHub team' : `An admin of ${institution ?? 'your institution'}`
  const title = rejected
    ? isInstitutionAdmin ? 'Your institution was not approved' : 'Teacher access was not approved'
    : isInstitutionAdmin ? 'Your institution is being reviewed' : 'Waiting for approval'
  const body = rejected
    ? isInstitutionAdmin
      ? `${institution ?? 'This institution'} was not approved. Contact the DeadlineHub team if you think this is a mistake.`
      : `${approver} reviewed your teacher account and did not approve it. Contact them if you think this is a mistake.`
    : isInstitutionAdmin
      ? `Thanks, ${profile?.full_name || 'there'}. ${institution ?? 'Your institution'} is registered. The DeadlineHub team reviews new institutions before they go live; you get your institution code as soon as it is approved.`
      : `Thanks, ${profile?.full_name || 'there'}. Your teacher account is set up. ${approver} needs to verify it before you can create courses and publish assignments.`
  const after = isInstitutionAdmin
    ? ['Share your institution code with your teachers and students.', 'Verify the teachers who sign up with it.', 'See every course and student of your institution in one place.']
    : ['Open My page in the sidebar and fill in your public page.', 'Add your courses there and choose which ones to show.', 'Share your page link. Students send a request and you approve them.']

  async function check() {
    setChecking(true)
    await refreshProfile()
    setChecking(false)
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-12">
      <Environment />
      <div className="rise w-full max-w-[28rem]">
        <div className="mb-8 flex items-center gap-3">
          <BrandMark />
          <span className="font-display text-lg font-semibold tracking-tight">DeadlineHub</span>
        </div>
        <Card>
          <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${rejected ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-600'}`}>
            <Icon size={22} aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-[1.6rem] font-semibold leading-tight tracking-tight">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>
          {!rejected && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">After approval</p>
              <ol className="mt-2 space-y-1.5 text-sm text-slate-700">
                {after.map((t, i) => (
                  <li key={t}><strong>{i + 1}.</strong> {t}</li>
                ))}
              </ol>
            </div>
          )}
          <dl className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 px-4 py-3 text-sm ring-1 ring-inset ring-slate-100">
            <div className="min-w-0">
              <dt className="text-xs text-slate-500">Account</dt>
              <dd className="mt-0.5 truncate font-medium text-slate-800">{profile?.email}</dd>
            </div>
            {institution && (
              <div className="col-span-2 min-w-0">
                <dt className="text-xs text-slate-500">Institution</dt>
                <dd className="mt-0.5 truncate font-medium text-slate-800">{institution}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-slate-500">Status</dt>
              <dd className={`mt-0.5 font-medium ${rejected ? 'text-rose-700' : 'text-indigo-700'}`}>{rejected ? 'Not approved' : 'Pending review'}</dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            {!rejected && (
              <button className={btn} onClick={check} disabled={checking}>
                {checking ? 'Checking…' : 'Check again'}
              </button>
            )}
            <button className={btnGhost} onClick={() => { window.location.hash = '#/login'; void supabase.auth.signOut() }}>Log out</button>
          </div>
        </Card>
      </div>
    </div>
  )
}
