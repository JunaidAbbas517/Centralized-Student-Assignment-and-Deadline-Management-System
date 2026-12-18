import { clearPendingJoin, pageSaveError, readPendingJoin, savePendingJoin, slugify, slugProblem } from './teacherPage'

describe('teacher page helpers', () => {
  it('builds a page address from a name', () => {
    expect(slugify('Dr. Wang Lin')).toBe('wang-lin')
    expect(slugify('Prof. Sara Malik')).toBe('sara-malik')
    expect(slugify('  José  Núñez!! ')).toBe('jose-nunez')
    expect(slugify('a'.repeat(60)).length).toBe(40)
  })

  it('validates page addresses like the database does', () => {
    expect(slugProblem('wang-lin')).toBeNull()
    expect(slugProblem('cs510')).toBeNull()
    expect(slugProblem('ab')).not.toBeNull()
    expect(slugProblem('Wang-Lin')).not.toBeNull()
    expect(slugProblem('wang--lin')).not.toBeNull()
    expect(slugProblem('-wang')).not.toBeNull()
    expect(slugProblem('wang lin')).not.toBeNull()
    expect(slugProblem('a'.repeat(41))).not.toBeNull()
  })

  it('explains a taken address', () => {
    expect(pageSaveError('duplicate key value violates unique constraint "teacher_pages_slug_key"', '23505')).toMatch(/already taken/)
    expect(pageSaveError('something else')).toBe('something else')
  })

  it('remembers a join until it is cleared', () => {
    clearPendingJoin()
    expect(readPendingJoin()).toBeNull()
    savePendingJoin({ slug: 'wang-lin', courseId: 'c4' })
    expect(readPendingJoin()).toEqual({ slug: 'wang-lin', courseId: 'c4' })
    clearPendingJoin()
    expect(readPendingJoin()).toBeNull()
  })
})
