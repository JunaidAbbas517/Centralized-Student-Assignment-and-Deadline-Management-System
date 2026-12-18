import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Quick actions link to a page with `?<param>` (for example `/courses/c1?new`). The element this ref
 * is attached to is then scrolled into view and its first field focused, so the teacher can start typing.
 */
export function useJumpTo<T extends HTMLElement = HTMLDivElement>(param: string) {
  const [params] = useSearchParams()
  const ref = useRef<T>(null)
  const wanted = params.has(param)
  useEffect(() => {
    const el = ref.current
    if (!wanted || !el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    el.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true })
  }, [wanted])
  return { ref, wanted }
}
