/**
 * Excel reports for teachers: a course gradebook, a class list and a missing-work report.
 * The builders are pure (data in, sheets out) so they can be tested; loadReportData fetches the rows.
 * Everything comes through the normal client, so RLS limits it to the teacher's own courses.
 */
import { supabase } from './supabase'
import type { Cell, Sheet } from './xlsx'

export interface RStudent { id: string; full_name: string; email: string }
export interface REnrollment { student_id: string; course_id: string; enrolled_at: string | null; student: RStudent }
export interface RCourse { id: string; name: string; course_code: string }
export interface RAssignment { id: string; course_id: string; title: string; current_deadline: string; total_marks: number }
export interface RSubmission { assignment_id: string; student_id: string; is_late: boolean; submitted_at: string }
export interface RGrade { assignment_id: string; student_id: string; marks: number }

export interface ReportData {
  enrollments: REnrollment[]
  assignments: RAssignment[]
  submissions: RSubmission[]
  grades: RGrade[]
}

export type WorkStatus =
  | { kind: 'graded'; marks: number; late: boolean }
  | { kind: 'to_grade'; late: boolean }
  | { kind: 'missing' }
  | { kind: 'not_due' }

const DAY = 86400000
const nameOf = (s: RStudent) => s.full_name || s.email
const byName = (a: RStudent, b: RStudent) => nameOf(a).localeCompare(nameOf(b))
const byDeadline = (a: RAssignment, b: RAssignment) => a.current_deadline.localeCompare(b.current_deadline)
const round1 = (n: number) => Math.round(n * 10) / 10
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** Lookup helpers built once per report. */
function index(data: ReportData) {
  const subs = new Map<string, RSubmission[]>()
  for (const s of data.submissions) {
    const k = `${s.assignment_id}|${s.student_id}`
    subs.set(k, [...(subs.get(k) ?? []), s])
  }
  const grades = new Map(data.grades.map((g) => [`${g.assignment_id}|${g.student_id}`, Number(g.marks)]))
  return {
    status(a: RAssignment, studentId: string, now: Date): WorkStatus {
      const k = `${a.id}|${studentId}`
      const attempts = subs.get(k) ?? []
      // The latest attempt decides whether the work counts as late.
      const latest = attempts.reduce<RSubmission | null>((m, s) => (!m || s.submitted_at > m.submitted_at ? s : m), null)
      const late = Boolean(latest?.is_late)
      const marks = grades.get(k)
      if (marks !== undefined) return { kind: 'graded', marks, late }
      if (latest) return { kind: 'to_grade', late }
      return new Date(a.current_deadline).getTime() <= now.getTime() ? { kind: 'missing' } : { kind: 'not_due' }
    },
  }
}

function statusCell(st: WorkStatus): Cell {
  switch (st.kind) {
    case 'graded': return { v: st.marks, s: st.late ? 'late' : undefined }
    case 'to_grade': return { v: st.late ? 'Late · to grade' : 'To grade', s: st.late ? 'late' : undefined }
    case 'missing': return { v: 'Missing', s: 'missing' }
    default: return { v: 'Not due', s: 'muted' }
  }
}

const stamp = (now: Date) =>
  now.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/** One row per student, one column per assignment, with late/missing flags and an average. */
export function gradebookSheets(course: RCourse, data: ReportData, now = new Date()): Sheet[] {
  const ix = index(data)
  const assignments = data.assignments.filter((a) => a.course_id === course.id).sort(byDeadline)
  const students = data.enrollments.filter((e) => e.course_id === course.id).map((e) => e.student).sort(byName)

  const header: Cell[] = [
    { v: 'Student', s: 'header' }, { v: 'Email', s: 'header' },
    ...assignments.map((a): Cell => ({ v: `${a.title} (/${formatNum(a.total_marks)})`, s: 'header' })),
    { v: 'Handed in', s: 'header' }, { v: 'Late', s: 'header' }, { v: 'Missing', s: 'header' }, { v: 'Average', s: 'header' },
  ]

  const studentAverages: number[] = []
  const body: Cell[][] = students.map((s) => {
    const sts = assignments.map((a) => ix.status(a, s.id, now))
    const handed = sts.filter((x) => x.kind === 'graded' || x.kind === 'to_grade').length
    const late = sts.filter((x) => (x.kind === 'graded' || x.kind === 'to_grade') && x.late).length
    const missing = sts.filter((x) => x.kind === 'missing').length
    const ratios = sts.flatMap((x, i) => (x.kind === 'graded' && assignments[i].total_marks > 0 ? [x.marks / assignments[i].total_marks] : []))
    const avg = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : null
    if (avg !== null) studentAverages.push(avg)
    return [
      nameOf(s), s.email, ...sts.map(statusCell),
      handed, late ? { v: late, s: 'late' } : 0, missing ? { v: missing, s: 'missing' } : 0,
      avg === null ? '' : { v: avg, s: 'percent' },
    ]
  })

  const classAvg: Cell[] = [
    { v: 'Class average', s: 'bold' }, { v: '', s: 'bold' },
    ...assignments.map((a): Cell => {
      const marks = students.flatMap((s) => {
        const st = ix.status(a, s.id, now)
        return st.kind === 'graded' ? [st.marks] : []
      })
      return { v: marks.length ? round1(marks.reduce((x, y) => x + y, 0) / marks.length) : '', s: 'boldNumber' }
    }),
    { v: '', s: 'bold' }, { v: '', s: 'bold' }, { v: '', s: 'bold' },
    { v: studentAverages.length ? studentAverages.reduce((a, b) => a + b, 0) / studentAverages.length : '', s: 'boldPercent' },
  ]

  const rows: Cell[][] = [
    [{ v: `${course.course_code} ${course.name} · Gradebook`, s: 'title' }],
    [{ v: `Exported ${stamp(now)} · ${plural(students.length, 'student')} · ${plural(assignments.length, 'assignment')}. Marks include grades not yet returned to students.`, s: 'muted' }],
    [],
    header,
    ...body,
    [],
    classAvg,
    [],
    [{ v: 'Key', s: 'bold' }],
    [{ v: 'Late', s: 'late' }, { v: 'Handed in after the deadline', s: 'muted' }],
    [{ v: 'Missing', s: 'missing' }, { v: 'Deadline passed and nothing handed in', s: 'muted' }],
    [{ v: 'To grade', s: undefined }, { v: 'Handed in, not graded yet', s: 'muted' }],
    [{ v: 'Not due', s: 'muted' }, { v: 'Deadline has not passed yet', s: 'muted' }],
  ]

  const gradebook: Sheet = {
    name: 'Gradebook',
    rows,
    header: 3,
    dataRows: body.length,
    freezeCols: 1,
    widths: [24, 28, ...assignments.map((a) => Math.min(26, Math.max(13, a.title.length * 0.7 + 6))), 11, 8, 10, 10],
  }

  const summary: Sheet = {
    name: 'Assignments',
    header: 0,
    widths: [32, 18, 9, 11, 8, 10, 9, 14, 11],
    rows: [
      ['Assignment', 'Deadline', 'Out of', 'Handed in', 'Late', 'Missing', 'Graded', 'Average mark', 'Average %'].map((v): Cell => ({ v, s: 'header' })),
      ...assignments.map((a): Cell[] => {
        const sts = students.map((s) => ix.status(a, s.id, now))
        const marks = sts.flatMap((x) => (x.kind === 'graded' ? [x.marks] : []))
        const mean = marks.length ? marks.reduce((x, y) => x + y, 0) / marks.length : null
        const missing = sts.filter((x) => x.kind === 'missing').length
        const late = sts.filter((x) => (x.kind === 'graded' || x.kind === 'to_grade') && x.late).length
        return [
          a.title, new Date(a.current_deadline), a.total_marks,
          `${sts.filter((x) => x.kind === 'graded' || x.kind === 'to_grade').length}/${students.length}`,
          late ? { v: late, s: 'late' } : 0, missing ? { v: missing, s: 'missing' } : 0, marks.length,
          mean === null ? '' : round1(mean),
          mean === null || !a.total_marks ? '' : { v: mean / a.total_marks, s: 'percent' },
        ]
      }),
    ],
  }
  return [gradebook, summary]
}

/** Names, emails and join dates for one course, with a quick count of handed-in and missing work. */
export function classListSheet(course: RCourse, data: ReportData, now = new Date()): Sheet {
  const ix = index(data)
  const assignments = data.assignments.filter((a) => a.course_id === course.id)
  const due = assignments.filter((a) => new Date(a.current_deadline).getTime() <= now.getTime()).length
  const rows = data.enrollments
    .filter((e) => e.course_id === course.id)
    .sort((a, b) => byName(a.student, b.student))
    .map((e, i): Cell[] => {
      const sts = assignments.map((a) => ix.status(a, e.student_id, now))
      const handed = sts.filter((x) => x.kind === 'graded' || x.kind === 'to_grade').length
      const missing = sts.filter((x) => x.kind === 'missing').length
      return [
        i + 1, nameOf(e.student), e.student.email, e.enrolled_at ? new Date(e.enrolled_at) : '',
        `${handed}/${assignments.length}`, missing ? { v: missing, s: 'missing' } : 0,
      ]
    })
  return {
    name: 'Class list',
    header: 3,
    dataRows: rows.length,
    widths: [5, 26, 32, 18, 12, 10],
    rows: [
      [{ v: `${course.course_code} ${course.name} · Class list`, s: 'title' }],
      [{ v: `Exported ${stamp(now)} · ${plural(rows.length, 'student')} · ${plural(due, 'deadline')} passed so far`, s: 'muted' }],
      [],
      ['#', 'Name', 'Email', 'Joined on', 'Handed in', 'Missing'].map((v): Cell => ({ v, s: 'header' })),
      ...rows,
    ],
  }
}

/** Who has not handed in what, across all of the teacher's courses. */
export function missingWorkSheets(courses: RCourse[], data: ReportData, now = new Date(), soonDays = 7): Sheet[] {
  const ix = index(data)
  const courseOf = new Map(courses.map((c) => [c.id, c]))
  const studentsIn = (courseId: string) => data.enrollments.filter((e) => e.course_id === courseId).map((e) => e.student)

  interface Item { s: RStudent; c: RCourse; a: RAssignment; days: number }
  const missing: Item[] = []
  const soon: Item[] = []
  for (const a of data.assignments) {
    const c = courseOf.get(a.course_id)
    if (!c) continue
    const diff = (now.getTime() - new Date(a.current_deadline).getTime()) / DAY
    for (const s of studentsIn(a.course_id)) {
      const st = ix.status(a, s.id, now)
      if (st.kind === 'missing') missing.push({ s, c, a, days: Math.max(0, Math.floor(diff)) })
      else if (st.kind === 'not_due' && -diff <= soonDays) soon.push({ s, c, a, days: Math.ceil(-diff) })
    }
  }
  missing.sort((x, y) => byName(x.s, y.s) || byDeadline(x.a, y.a))
  soon.sort((x, y) => byDeadline(x.a, y.a) || byName(x.s, y.s))

  const perStudent = new Map<string, { s: RStudent; n: number; codes: Set<string>; oldest: number }>()
  for (const m of missing) {
    const e = perStudent.get(m.s.id) ?? { s: m.s, n: 0, codes: new Set<string>(), oldest: 0 }
    e.n++
    e.codes.add(m.c.course_code)
    e.oldest = Math.max(e.oldest, m.days)
    perStudent.set(m.s.id, e)
  }
  const people = [...perStudent.values()].sort((a, b) => b.n - a.n || byName(a.s, b.s))

  const head = (cols: string[]) => cols.map((v): Cell => ({ v, s: 'header' }))
  return [
    {
      name: 'Missing work',
      header: 3,
      dataRows: missing.length,
      freezeCols: 1,
      widths: [24, 30, 11, 24, 30, 18, 13],
      rows: [
        [{ v: 'Missing work · all courses', s: 'title' }],
        [{
          v: missing.length
            ? `Exported ${stamp(now)} · ${plural(missing.length, 'missing piece')} of work from ${plural(people.length, 'student')} in ${plural(courses.length, 'course')}`
            : `Exported ${stamp(now)} · Nothing is missing. Every student has handed in everything that is due.`,
          s: 'muted',
        }],
        [],
        head(['Student', 'Email', 'Course code', 'Course', 'Assignment', 'Deadline', 'Days overdue']),
        ...missing.map((m): Cell[] => [
          nameOf(m.s), m.s.email, m.c.course_code, m.c.name, m.a.title,
          { v: new Date(m.a.current_deadline), s: 'late' }, { v: m.days, s: 'missing' },
        ]),
      ],
    },
    {
      name: 'By student',
      header: 0,
      widths: [24, 30, 14, 30, 22],
      rows: [
        head(['Student', 'Email', 'Missing', 'Courses', 'Oldest (days overdue)']),
        ...people.map((p): Cell[] => [nameOf(p.s), p.s.email, { v: p.n, s: 'missing' }, [...p.codes].sort().join(', '), p.oldest]),
      ],
    },
    {
      name: `Due in ${soonDays} days`,
      header: 2,
      dataRows: soon.length,
      widths: [24, 30, 11, 30, 18, 10],
      rows: [
        [{ v: `Not handed in yet, due in the next ${soonDays} days. A good list for a reminder.`, s: 'muted' }],
        [],
        head(['Student', 'Email', 'Course code', 'Assignment', 'Deadline', 'Days left']),
        ...soon.map((m): Cell[] => [nameOf(m.s), m.s.email, m.c.course_code, m.a.title, new Date(m.a.current_deadline), m.days]),
      ],
    },
  ]
}

function formatNum(n: number) {
  return Number.isInteger(n) ? String(n) : String(round1(n))
}

/** Everything the reports need for the given courses, in four queries. */
export async function loadReportData(courseIds: string[]): Promise<ReportData> {
  if (courseIds.length === 0) return { enrollments: [], assignments: [], submissions: [], grades: [] }
  const [e, a] = await Promise.all([
    supabase.from('enrollments').select('student_id, course_id, enrolled_at, profiles(id, full_name, email)').in('course_id', courseIds),
    supabase.from('assignments').select('id, course_id, title, current_deadline, total_marks').in('course_id', courseIds),
  ])
  if (e.error) throw new Error(e.error.message)
  if (a.error) throw new Error(a.error.message)
  const assignments = ((a.data ?? []) as RAssignment[]).map((x) => ({ ...x, total_marks: Number(x.total_marks) }))
  const ids = assignments.map((x) => x.id)
  const [s, g] = ids.length
    ? await Promise.all([
        supabase.from('submissions').select('assignment_id, student_id, is_late, submitted_at').in('assignment_id', ids),
        supabase.from('grades').select('assignment_id, student_id, marks').in('assignment_id', ids),
      ])
    : [{ data: [], error: null }, { data: [], error: null }]
  if (s.error) throw new Error(s.error.message)
  if (g.error) throw new Error(g.error.message)
  const enrollments = ((e.data ?? []) as unknown as (Omit<REnrollment, 'student'> & { profiles: RStudent | null })[]).flatMap((r) =>
    r.profiles ? [{ student_id: r.student_id, course_id: r.course_id, enrolled_at: r.enrolled_at ?? null, student: r.profiles }] : [],
  )
  return {
    enrollments,
    assignments,
    submissions: (s.data ?? []) as RSubmission[],
    grades: ((g.data ?? []) as RGrade[]).map((x) => ({ ...x, marks: Number(x.marks) })),
  }
}
