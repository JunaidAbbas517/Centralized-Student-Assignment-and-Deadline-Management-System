import { roleLabel, spaceOf, wrongSpaceMessage } from './spaces'

describe('account spaces', () => {
  it('puts every account in exactly one login tab', () => {
    expect(spaceOf({ role: 'student', institution_id: null })).toBe('individual')
    expect(spaceOf({ role: 'instructor', institution_id: undefined })).toBe('individual')
    expect(spaceOf({ role: 'student', institution_id: 'i1' })).toBe('institution')
    expect(spaceOf({ role: 'instructor', institution_id: 'i1' })).toBe('institution')
    expect(spaceOf({ role: 'institution_admin', institution_id: 'i1' })).toBe('admin')
    expect(spaceOf({ role: 'admin', institution_id: null })).toBe('admin')
  })

  it('points to the right tab after a mismatch', () => {
    expect(wrongSpaceMessage({ role: 'student', institution_id: 'i1' })).toMatch(/"Institution"/)
    expect(wrongSpaceMessage({ role: 'instructor', institution_id: null })).toMatch(/"Individual"/)
    expect(wrongSpaceMessage({ role: 'admin', institution_id: null })).toMatch(/"Admin"/)
  })

  it('labels roles', () => {
    expect(roleLabel({ role: 'institution_admin' })).toBe('Institution admin')
    expect(roleLabel({ role: 'instructor' })).toBe('Teacher')
  })
})
