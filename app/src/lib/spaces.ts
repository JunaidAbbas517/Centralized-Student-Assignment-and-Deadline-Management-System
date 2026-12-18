import type { Profile } from './types'

/**
 * The three login tabs. Every account belongs to exactly one:
 *  - individual: independent teachers and their students
 *  - institution: teachers and students of an institution
 *  - admin: institution admins and the platform admin
 */
export type Space = 'individual' | 'institution' | 'admin'

export const SPACE_LABEL: Record<Space, string> = {
  individual: 'Individual',
  institution: 'Institution',
  admin: 'Admin',
}

export function spaceOf(p: Pick<Profile, 'role' | 'institution_id'>): Space {
  if (p.role === 'admin' || p.role === 'institution_admin') return 'admin'
  return p.institution_id ? 'institution' : 'individual'
}

/** Shown when someone logs in on the wrong tab. */
export function wrongSpaceMessage(p: Pick<Profile, 'role' | 'institution_id'>): string {
  const space = spaceOf(p)
  const what =
    space === 'admin' ? 'an admin account' : space === 'institution' ? 'an institution account' : 'an individual account'
  return `This is ${what}. Choose "${SPACE_LABEL[space]}" above to log in.`
}

/** A short label for a role, used in the sidebar and user lists. */
export function roleLabel(p: Pick<Profile, 'role'>): string {
  switch (p.role) {
    case 'admin':
      return 'Platform admin'
    case 'institution_admin':
      return 'Institution admin'
    case 'instructor':
      return 'Teacher'
    default:
      return 'Student'
  }
}
