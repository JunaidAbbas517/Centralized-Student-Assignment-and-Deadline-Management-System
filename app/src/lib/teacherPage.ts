import type { PageAccent } from './types'

/** Lower-case words joined by single hyphens, 3–40 characters (matches the database check). */
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** Turns a name like "Dr. Wang Lin" into a page address such as "wang-lin". */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\b(dr|prof|mr|mrs|ms)\.?\s+/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
}

/** Returns a message explaining what is wrong with a page address, or null if it is valid. */
export function slugProblem(slug: string): string | null {
  if (slug.length < 3) return 'Use at least 3 characters.'
  if (slug.length > 40) return 'Use at most 40 characters.'
  if (!SLUG_RE.test(slug)) return 'Use lower-case letters, numbers and single hyphens only (for example wang-lin).'
  return null
}

/** The shareable link to a teacher page, or to one course on it. */
export function pageUrl(slug: string, courseId?: string): string {
  const base = `${window.location.origin}${window.location.pathname}#/t/${slug}`
  return courseId ? `${base}/join/${courseId}` : base
}

/** Colours for each page accent: hero background, accent, and soft tint. */
export const ACCENTS: Record<PageAccent, { name: string; hero: string; accent: string; soft: string; on: string }> = {
  violet: { name: 'Violet', hero: '#13112e', accent: '#5443cc', soft: '#efedfb', on: '#c9c2ff' },
  teal: { name: 'Teal', hero: '#0b2427', accent: '#0f8a8a', soft: '#e3f4f3', on: '#9fe3dd' },
  orange: { name: 'Orange', hero: '#2a160c', accent: '#d0612d', soft: '#fdeee5', on: '#ffc7a6' },
  blue: { name: 'Blue', hero: '#0d1a33', accent: '#2f62d8', soft: '#e8eefc', on: '#a9c3ff' },
}

// ---------- Pending join ----------
// When a visitor signs up from a join link and must confirm their email first, the join
// is remembered here and finished automatically after they log in.

const PENDING_KEY = 'dh-pending-join'

export interface PendingJoin {
  slug: string
  courseId: string
}

export function savePendingJoin(join: PendingJoin) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify({ ...join, at: Date.now() }))
  } catch {
    // storage blocked: the student can open the link again
  }
}

/** The remembered join, if it is less than a week old. */
export function readPendingJoin(): PendingJoin | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as Partial<PendingJoin> & { at?: number }
    if (typeof v.slug !== 'string' || typeof v.courseId !== 'string') return null
    if (typeof v.at === 'number' && Date.now() - v.at > 7 * 864e5) {
      clearPendingJoin()
      return null
    }
    return { slug: v.slug, courseId: v.courseId }
  } catch {
    return null
  }
}

export function clearPendingJoin() {
  try {
    localStorage.removeItem(PENDING_KEY)
  } catch {
    // ignore
  }
}

/** Maps database errors from saving a page to a message a teacher can act on. */
export function pageSaveError(message: string, code?: string): string {
  if (code === '23505' || /teacher_pages_slug_key|duplicate key/i.test(message)) {
    return 'That page address is already taken. Try another one.'
  }
  if (/teacher_pages_slug_check/i.test(message)) return 'Use lower-case letters, numbers and single hyphens only.'
  if (/check constraint/i.test(message)) return 'One of the fields is too long. Shorten it and try again.'
  return message
}
