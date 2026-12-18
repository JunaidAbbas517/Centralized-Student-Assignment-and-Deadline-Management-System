import { useState } from 'react'
import { Building2, Check, X } from 'lucide-react'
import { Card, ErrorText, PageHeader, Pill } from '../../components/ui'
import { formatDay } from '../../lib/dates'
import type { AccountStatus } from '../../lib/types'
import { LoadingState } from '../Dashboard'
import { setInstitutionStatus, useAdminData, type InstitutionSummary } from './adminData'

function StatusPill({ status }: { status: AccountStatus }) {
  if (status === 'pending') return <Pill tone="changed">Waiting for approval</Pill>
  if (status === 'rejected') return <Pill tone="overdue">Rejected</Pill>
  return <Pill tone="completed">Active</Pill>
}

function Actions({ inst, onDone }: { inst: InstitutionSummary; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function set(status: AccountStatus) {
    setBusy(true)
    setError(null)
    const err = await setInstitutionStatus(inst.id, status)
    setBusy(false)
    if (err) setError(err)
    else onDone()
  }

  const base = 'tap inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold disabled:opacity-50'
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {inst.status !== 'active' && (
        <button className={`${base} bg-emerald-600 text-white hover:bg-emerald-700`} disabled={busy} onClick={() => set('active')}>
          <Check size={14} aria-hidden="true" /> Approve
        </button>
      )}
      {inst.status !== 'rejected' && (
        <button
          className={`${base} text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:ring-rose-200`}
          disabled={busy}
          onClick={() => set('rejected')}
        >
          <X size={14} aria-hidden="true" /> {inst.status === 'active' ? 'Suspend' : 'Reject'}
        </button>
      )}
      {error && <span className="w-full text-right"><ErrorText message={error} /></span>}
    </div>
  )
}

/** Platform admin: approve institutions that registered, and see each one's size. */
export default function AdminInstitutions() {
  const { stats, error, loading, reload } = useAdminData('platform')
  if (loading) return <LoadingState />
  const list = stats?.institution_list ?? []

  return (
    <>
      <PageHeader eyebrow="Platform admin" title="Institutions" />
      <p className="rise -mt-3 mb-6 max-w-[62ch] text-sm text-slate-600">
        Schools, colleges and universities register from the login page. Approving one activates its admin and its
        institution code; its admin then verifies the institution's own teachers.
      </p>
      <ErrorText message={error} />
      <Card className="rise !p-0 overflow-hidden" style={{ ['--i' as string]: 1 }}>
        {list.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <Building2 size={22} className="text-slate-400" aria-hidden="true" />
            <p className="mt-2 text-sm text-slate-500">No institution has registered yet.</p>
          </div>
        ) : (
          <ul>
            {list.map((i) => (
              <li
                key={i.id}
                className={`flex flex-col gap-3 border-b border-slate-100 px-6 py-4 last:border-b-0 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.3fr)] md:items-center md:gap-4 ${
                  i.status === 'pending' ? 'bg-orange-50/40' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                    <Building2 size={18} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-900">{i.name}</div>
                    <div className="truncate text-sm text-slate-500">{i.admins || 'No admin'}</div>
                  </div>
                </div>
                <div className="space-y-1">
                  <StatusPill status={i.status} />
                  <div className="font-mono text-[11px] text-slate-500">Registered {formatDay(i.created_at)}</div>
                </div>
                <div className="text-sm text-slate-600">
                  <div><span className="tnum font-semibold text-slate-900">{i.teachers}</span> teachers</div>
                  <div><span className="tnum font-semibold text-slate-900">{i.students}</span> students</div>
                  {i.status === 'active' && <div className="font-mono text-[11px] text-slate-500">Code {i.code}</div>}
                </div>
                <Actions inst={i} onDone={reload} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}
