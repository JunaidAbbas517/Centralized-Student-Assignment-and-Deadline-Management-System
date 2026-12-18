import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { AccountStatus, Profile } from '../../lib/types'

export interface CourseSummary {
  id: string
  name: string
  course_code: string
  archived: boolean
  instructor: string
  students: number
  assignments: number
}

export interface AdminStats {
  students: number
  instructors: number
  pending: number
  rejected: number
  courses: number
  archived_courses: number
  assignments: number
  upcoming: number
  enrollments: number
  deadline_changes: number
  new_users_7d: number
  completed: number
  institutions: number
  pending_institutions: number
  course_list: CourseSummary[]
  institution_list: InstitutionSummary[]
}

export interface InstitutionSummary {
  id: string
  name: string
  code: string
  status: AccountStatus
  created_at: string
  admins: string | null
  teachers: number
  students: number
}

/** What an institution admin sees: their own institution only. */
export interface InstitutionStats {
  id: string
  name: string
  code: string
  teachers: number
  pending: number
  students: number
  courses: number
  enrollments: number
  assignments: number
  course_list: CourseSummary[]
}

/** A profile with the name of its institution (null for individual accounts). */
export type Person = Profile & { institutions: { name: string } | null }

/**
 * Everything the admin pages show. The platform admin gets platform figures and every account;
 * an institution admin gets their institution's figures and its members (row-level security scopes the list).
 */
export function useAdminData(kind: 'platform' | 'institution' = 'platform') {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [institution, setInstitution] = useState<InstitutionStats | null>(null)
  const [people, setPeople] = useState<Person[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    const [s, p] = await Promise.all([
      supabase.rpc(kind === 'platform' ? 'admin_stats' : 'institution_stats'),
      supabase.from('profiles').select('*, institutions(name)').order('created_at', { ascending: false }),
    ])
    setError(s.error?.message ?? p.error?.message ?? null)
    if (s.data && kind === 'platform') setStats(s.data as AdminStats)
    if (s.data && kind === 'institution') setInstitution(s.data as InstitutionStats)
    setPeople((p.data ?? []) as unknown as Person[])
    setLoading(false)
  }, [kind])

  useEffect(() => {
    void reload()
  }, [reload])

  return { stats, institution, people, error, loading, reload }
}

export async function setInstitutionStatus(id: string, status: AccountStatus) {
  const { error } = await supabase.rpc('set_institution_status', { p_institution: id, p_status: status })
  if (!error) window.dispatchEvent(new Event('admin-changed'))
  return error?.message ?? null
}

export async function setInstructorStatus(userId: string, status: AccountStatus) {
  const { error } = await supabase.rpc('set_instructor_status', { p_user: userId, p_status: status })
  if (!error) window.dispatchEvent(new Event('admin-changed'))
  return error?.message ?? null
}

export function initials(name: string): string {
  return name.split(/\s+/).filter((p) => p && !p.endsWith('.')).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?'
}
