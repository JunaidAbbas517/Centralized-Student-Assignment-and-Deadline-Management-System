import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { supabase } from '../../lib/supabase'
import type { PublicTeacherPage } from '../../lib/types'

/** Loads a teacher's public page. It reloads when the visitor logs in or out, so each course's join status stays current. */
export function useTeacherPage(slug: string | undefined) {
  const { session } = useAuth()
  const userId = session?.user.id
  const [page, setPage] = useState<PublicTeacherPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!slug) return
    const { data, error } = await supabase.rpc('get_teacher_page', { p_slug: slug })
    setError(error ? error.message : null)
    setPage((data as PublicTeacherPage | null) ?? null)
    setLoading(false)
  }, [slug])

  useEffect(() => {
    void load()
  }, [load, userId])

  return { page, loading, error, reload: load }
}

export function initials(name: string): string {
  return name.split(/\s+/).filter((p) => p && !p.endsWith('.')).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?'
}

/** Course stripe colours on a teacher page: the page accent first, then fixed companions. */
export function stripeColors(accent: string): { dot: string; soft: string }[] {
  return [
    { dot: accent, soft: `${accent}1a` },
    { dot: '#0f766e', soft: '#e1f3f1' },
    { dot: '#c2410c', soft: '#fdeee5' },
    { dot: '#2f62d8', soft: '#e8eefc' },
    { dot: '#a1367a', soft: '#fbe8f3' },
  ]
}
