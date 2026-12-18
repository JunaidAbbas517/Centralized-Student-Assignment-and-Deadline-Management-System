import { describe, expect, it } from 'vitest'
import { classListSheet, gradebookSheets, missingWorkSheets, type ReportData } from './reports'
import { buildXlsx, colName, crc32, sheetNames, type Cell } from './xlsx'

const now = new Date('2026-12-17T12:00:00Z')
const day = (d: number) => new Date(now.getTime() + d * 86400000).toISOString()
const course = { id: 'c1', name: 'Data Structures', course_code: 'CS201' }
const other = { id: 'c2', name: 'Algorithms', course_code: 'CS310' }
const st = (id: string, full_name: string) => ({ id, full_name, email: `${id}@uni.edu` })

const data: ReportData = {
  enrollments: [
    { student_id: 'b', course_id: 'c1', enrolled_at: day(-40), student: st('b', 'Ben Carter') },
    { student_id: 'a', course_id: 'c1', enrolled_at: day(-41), student: st('a', 'Aisha Khan') },
    { student_id: 'b', course_id: 'c2', enrolled_at: day(-40), student: st('b', 'Ben Carter') },
  ],
  assignments: [
    { id: 'x2', course_id: 'c1', title: 'Lab 2', current_deadline: day(-2), total_marks: 20 },
    { id: 'x1', course_id: 'c1', title: 'Lab 1', current_deadline: day(-10), total_marks: 10 },
    { id: 'x3', course_id: 'c1', title: 'Project', current_deadline: day(5), total_marks: 100 },
    { id: 'y1', course_id: 'c2', title: 'Sorting', current_deadline: day(-1), total_marks: 10 },
  ],
  submissions: [
    { assignment_id: 'x1', student_id: 'a', is_late: false, submitted_at: day(-11) },
    { assignment_id: 'x2', student_id: 'a', is_late: true, submitted_at: day(-1) },
    { assignment_id: 'x1', student_id: 'b', is_late: false, submitted_at: day(-12) },
  ],
  grades: [
    { assignment_id: 'x1', student_id: 'a', marks: 8 },
    { assignment_id: 'x1', student_id: 'b', marks: 6 },
  ],
}

const value = (c: Cell) => (c !== null && typeof c === 'object' && !(c instanceof Date) ? c.v : c)
const style = (c: Cell) => (c !== null && typeof c === 'object' && !(c instanceof Date) ? c.s : undefined)

describe('gradebook', () => {
  const [book, summary] = gradebookSheets(course, data, now)
  const header = book.rows[book.header!].map(value)
  const row = (name: string) => book.rows.find((r) => value(r[0]) === name)!

  it('has a column per assignment, ordered by deadline, and the totals', () => {
    expect(header).toEqual(['Student', 'Email', 'Lab 1 (/10)', 'Lab 2 (/20)', 'Project (/100)', 'Handed in', 'Late', 'Missing', 'Average'])
  })

  it('lists students by name with marks and flags', () => {
    const body = book.rows.slice(book.header! + 1, book.header! + 1 + book.dataRows!)
    expect(body.map((r) => value(r[0]))).toEqual(['Aisha Khan', 'Ben Carter'])
    const aisha = row('Aisha Khan')
    expect(value(aisha[2])).toBe(8)
    expect(value(aisha[3])).toBe('Late · to grade')
    expect(style(aisha[3])).toBe('late')
    expect(value(aisha[4])).toBe('Not due')
    expect(value(aisha[5])).toBe(2)
    expect(value(aisha[8])).toBeCloseTo(0.8)
    const ben = row('Ben Carter')
    expect(value(ben[3])).toBe('Missing')
    expect(style(ben[3])).toBe('missing')
    expect(value(ben[7])).toBe(1)
  })

  it('adds a class average row', () => {
    const avg = row('Class average')
    expect(value(avg[2])).toBe(7)
    expect(value(avg[8])).toBeCloseTo(0.7)
  })

  it('summarises each assignment', () => {
    const lab2 = summary.rows.find((r) => value(r[0]) === 'Lab 2')!
    expect(value(lab2[3])).toBe('1/2')
    expect(value(lab2[4])).toBe(1)
    expect(value(lab2[5])).toBe(1)
  })
})

describe('class list', () => {
  it('lists students with join dates and missing counts', () => {
    const sheet = classListSheet(course, data, now)
    const body = sheet.rows.slice(sheet.header! + 1)
    expect(body.map((r) => value(r[1]))).toEqual(['Aisha Khan', 'Ben Carter'])
    expect(value(body[0][3])).toBeInstanceOf(Date)
    expect(value(body[1][4])).toBe('1/3')
    expect(value(body[1][5])).toBe(1)
  })
})

describe('missing work', () => {
  const [list, people, soon] = missingWorkSheets([course, other], data, now)
  it('lists each missing piece across courses', () => {
    const body = list.rows.slice(list.header! + 1)
    expect(body.map((r) => [value(r[0]), value(r[2]), value(r[4]), value(r[6])])).toEqual([
      ['Ben Carter', 'CS201', 'Lab 2', 2],
      ['Ben Carter', 'CS310', 'Sorting', 1],
    ])
  })
  it('counts per student and lists work due soon', () => {
    expect(people.rows.slice(1).map((r) => [value(r[0]), value(r[2]), value(r[3])])).toEqual([['Ben Carter', 2, 'CS201, CS310']])
    expect(soon.rows.slice(soon.header! + 1).map((r) => value(r[0]))).toEqual(['Aisha Khan', 'Ben Carter'])
  })
})

describe('xlsx writer', () => {
  it('computes standard CRC-32 and column names', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
    expect([colName(0), colName(25), colName(26), colName(701)]).toEqual(['A', 'Z', 'AA', 'ZZ'])
  })
  it('makes sheet names Excel accepts', () => {
    expect(sheetNames(['a/b', 'A/B', 'x'.repeat(40)])).toEqual(['a b', 'A B 2', 'x'.repeat(31)])
  })
  it('produces a zip with the workbook parts', () => {
    const sheets = [...gradebookSheets(course, data, now), classListSheet(course, data, now), ...missingWorkSheets([course, other], data, now)]
    const bytes = buildXlsx(sheets)
    expect([...bytes.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04])
    const text = new TextDecoder().decode(bytes)
    expect(text).toContain('xl/worksheets/sheet6.xml')
    expect(text).toContain('Late · to grade')
  })
})
