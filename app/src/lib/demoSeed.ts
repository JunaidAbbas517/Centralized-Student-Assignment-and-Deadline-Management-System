type Row = Record<string, unknown>

/** Local date `offset` days from today at hh:mm, as an ISO string. */
const dayAt = (offset: number, h = 23, m = 59) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

/** Column defaults from schema.sql for an assignment's submission rules. */
export const ASSIGNMENT_DEFAULTS: Row = {
  total_marks: 100, submission_type: 'file', allowed_extensions: ['pdf', 'zip'], max_file_mb: 20, max_files: 5,
  summary_required: false, allow_late: true,
}

/** The demo student's handed-in work: [assignment, days before the deadline, returned marks or null, late]. */
const HANDED_IN: [string, number, number | null, boolean][] = [
  ['m1', 1, 92, false], ['m2', 2, 78, false], ['m3', 1, 86, false],
  ['s1', 0, 88, false], ['s2', -1, 70, true], ['s3', 1, null, false], ['s4', 2, null, false],
  ['i1', 3, 95, false],
]

/** Sample data for demo mode (design preview). */
export function seed(): Record<string, Row[]> {
  const a = (id: string, course: string, title: string, deadline: string, description = '', created = dayAt(-40, 9, 5)): Row => ({
    id, course_id: course, title, description, current_deadline: deadline, created_at: created,
    ...ASSIGNMENT_DEFAULTS,
  })
  const assignments: Row[] = [
    // Machine Learning (7)
    a('m1', 'c1', 'Lab 1: Linear regression', dayAt(-35)),
    a('m2', 'c1', 'Lab 2: Logistic regression', dayAt(-25)),
    a('m3', 'c1', 'Quiz 3: Neural networks', dayAt(-14)),
    a('m4', 'c1', 'Lab 3: Convolutional networks', dayAt(-1), 'Train a small CNN on CIFAR-10 and report accuracy and loss curves.'),
    a('m5', 'c1', 'Quiz 4: Optimization', dayAt(3, 10, 0), 'Gradient descent variants, momentum, and Adam.'),
    a('m6', 'c1', 'Project proposal', dayAt(17), 'One-page proposal with dataset and evaluation plan.'),
    a('m7', 'c1', 'Lab 4: RNNs', dayAt(24)),
    // Intelligent Software Engineering (6)
    a('s1', 'c2', 'Project charter', dayAt(-33)),
    a('s2', 'c2', 'Use case diagrams', dayAt(-26)),
    a('s3', 'c2', 'Sprint 1 demo', dayAt(-18)),
    a('s4', 'c2', 'Reading summary', dayAt(-9)),
    a('s5', 'c2', 'Requirements specification', dayAt(2), 'Write an SRS for your project, including use cases and functional requirements.'),
    a('s6', 'c2', 'Sprint 2 demo slides', dayAt(15, 14, 0)),
    // Medical Image Analysis (4)
    a('i1', 'c3', 'Reading summary: U-Net', dayAt(-30)),
    a('i2', 'c3', 'Dataset exploration', dayAt(-12)),
    a('i3', 'c3', 'Segmentation Report', dayAt(13), 'Train a segmentation model on the course dataset and submit a written report of the method and results.'),
    a('i4', 'c3', 'Paper review', dayAt(21)),
    // Computer Vision (3): listed on the teacher page, nobody enrolled yet
    a('v1', 'c4', 'Lab 1: Image filtering', dayAt(6), 'Implement Gaussian and Sobel filters and compare the results.'),
    a('v2', 'c4', 'Lab 2: Feature matching', dayAt(16), 'Match SIFT/ORB features between image pairs.'),
    a('v3', 'c4', 'Mini project: Object detection', dayAt(30), 'Fine-tune a detector on a small dataset and report mAP.'),
    // Data Structures at Riverside University (2)
    a('r1', 'c5', 'Lab 1: Linked lists', dayAt(4), 'Implement a doubly linked list with unit tests.'),
    a('r2', 'c5', 'Assignment 1: Hash tables', dayAt(12), 'Compare chaining and open addressing on the given workloads.'),
  ]
  const data: Record<string, Row[]> = {
    profiles: [
      { id: 'u-admin', full_name: 'Site Admin', email: 'admin@demo.edu', role: 'admin', status: 'active', created_at: dayAt(-40, 10, 0) },
      { id: 'u-inst', full_name: 'Dr. Wang Lin', email: 'instructor@demo.edu', role: 'instructor', status: 'active', created_at: dayAt(-30, 10, 0) },
      { id: 'u-inst2', full_name: 'Prof. Sara Malik', email: 'sara@demo.edu', role: 'instructor', status: 'pending', created_at: dayAt(-1, 10, 0) },
      { id: 'u-inst3', full_name: 'Li Hua', email: 'lihua@demo.edu', role: 'instructor', status: 'pending', created_at: dayAt(-3, 10, 0) },
      { id: 'u-stu', full_name: 'Alex Chen', email: 'student@demo.edu', role: 'student', status: 'active', created_at: dayAt(-28, 10, 0) },
      { id: 'u-stu2', full_name: 'Chen Mei', email: 'chen@demo.edu', role: 'student', status: 'active', created_at: dayAt(-5, 10, 0) },
      // A fresh student with no courses, for trying the join-by-link flow.
      { id: 'u-stu3', full_name: 'Sam Lee', email: 'newstudent@demo.edu', role: 'student', status: 'active', created_at: dayAt(0, 9, 0) },
      // Riverside University: an approved institution with its own admin, teachers and students.
      { id: 'u-uadm', full_name: 'Dr. Amina Yusuf', email: 'uniadmin@demo.edu', role: 'institution_admin', status: 'active', institution_id: 'i-river', created_at: dayAt(-20, 9, 0) },
      { id: 'u-uins', full_name: 'Prof. David Okafor', email: 'uniteacher@demo.edu', role: 'instructor', status: 'active', institution_id: 'i-river', created_at: dayAt(-18, 9, 0) },
      { id: 'u-uins2', full_name: 'Maria Gomez', email: 'newteacher@demo.edu', role: 'instructor', status: 'pending', institution_id: 'i-river', created_at: dayAt(-1, 15, 0) },
      { id: 'u-ustu', full_name: 'Lina Park', email: 'unistudent@demo.edu', role: 'student', status: 'active', institution_id: 'i-river', created_at: dayAt(-15, 9, 0) },
      // Northgate College registered but is not approved yet.
      { id: 'u-nadm', full_name: 'Omar Siddiqui', email: 'northgate@demo.edu', role: 'institution_admin', status: 'pending', institution_id: 'i-north', created_at: dayAt(0, 8, 0) },
    ],
    institutions: [
      { id: 'i-river', name: 'Riverside University', code: 'RIVER26A', status: 'active', created_at: dayAt(-20, 9, 0) },
      { id: 'i-north', name: 'Northgate College', code: 'NORTH26B', status: 'pending', created_at: dayAt(0, 8, 0) },
    ],
    courses: [
      {
        id: 'c1', instructor_id: 'u-inst', name: 'Machine Learning', course_code: 'CS510', enrollment_code: 'ML510ABC', archived: false, created_at: dayAt(-60),
        description: 'Supervised learning, neural networks and model evaluation, with weekly labs.', schedule: 'Mon 10:00-12:00', show_on_page: true,
      },
      {
        id: 'c2', instructor_id: 'u-inst', name: 'Intelligent Software Engineering', course_code: 'CS520', enrollment_code: 'ISE520XY', archived: false, created_at: dayAt(-59),
        description: 'Requirements, design, testing and AI-assisted development in a team project.', schedule: 'Wed 14:00-16:00', show_on_page: true,
      },
      {
        id: 'c3', instructor_id: 'u-inst', name: 'Medical Image Analysis', course_code: 'CS530', enrollment_code: 'MIA530QR', archived: false, created_at: dayAt(-58),
        description: 'Segmentation and classification of medical images, with a hands-on project.', schedule: 'Fri 09:00-11:00', show_on_page: true,
      },
      {
        id: 'c4', instructor_id: 'u-inst', name: 'Computer Vision', course_code: 'CS540', enrollment_code: 'CV540KLM', archived: false, created_at: dayAt(-20),
        description: 'Image features, detection and modern vision models, with weekly labs.', schedule: 'Thu 10:00-12:00', show_on_page: true,
      },
      {
        id: 'c5', instructor_id: 'u-uins', name: 'Data Structures', course_code: 'CS201', enrollment_code: 'DS201RVU', archived: false, created_at: dayAt(-16),
        description: 'Lists, trees, graphs and hashing, with weekly programming labs.', schedule: 'Mon & Wed 09:00-10:30', show_on_page: true,
      },
    ],
    teacher_pages: [
      {
        id: 'tp-inst', instructor_id: 'u-inst', slug: 'wang-lin', title: 'Associate Professor, School of Computer Science',
        headline: 'Machine learning, software engineering and medical imaging',
        bio: 'I teach graduate courses in machine learning, software engineering and medical image analysis. Request to join a course below and I will approve you. Deadlines, announcements and submissions appear in your dashboard after you join.',
        office_hours: 'Tue & Thu 14:00-16:00, Room 402', contact_email: 'instructor@demo.edu', show_email: true, accent: 'violet', published: true,
        updated_at: dayAt(-2, 10, 0),
      },
    ],
    join_requests: [
      { id: 'jr1', course_id: 'c3', student_id: 'u-stu2', status: 'pending', created_at: dayAt(0, 8, 30), decided_at: null },
    ],
    enrollments: [
      { id: 'e1', student_id: 'u-stu', course_id: 'c1' },
      { id: 'e2', student_id: 'u-stu', course_id: 'c2' },
      { id: 'e3', student_id: 'u-stu', course_id: 'c3' },
      { id: 'e4', student_id: 'u-stu2', course_id: 'c1' },
      { id: 'e5', student_id: 'u-ustu', course_id: 'c5' },
    ],
    assignments,
    deadline_changes: [
      {
        id: 'd1', assignment_id: 'i3', previous_deadline: dayAt(9), new_deadline: dayAt(13), changed_by: 'u-inst',
        reason: 'Extended because access to the dataset was delayed.', changed_at: dayAt(0, 15, 40),
      },
    ],
    assignment_progress: [
      ...HANDED_IN.map(([id]) => ({ id: `p-${id}`, student_id: 'u-stu', assignment_id: id, status: 'completed' })),
      { id: 'p-s5', student_id: 'u-stu', assignment_id: 's5', status: 'in_progress' },
      { id: 'p-m6', student_id: 'u-stu', assignment_id: 'm6', status: 'in_progress' },
    ],
    notifications: [
      { id: 'n1', recipient_id: 'u-stu', assignment_id: 'i3', deadline_change_id: 'd1', type: 'deadline_changed', message: 'Deadline changed: Segmentation Report', is_read: false, created_at: dayAt(0, 15, 40) },
      { id: 'n2', recipient_id: 'u-stu', assignment_id: 's5', deadline_change_id: null, type: 'reminder', message: 'Reminder: Requirements specification due in 2 days', is_read: false, created_at: dayAt(0, 9, 0) },
      { id: 'n3', recipient_id: 'u-stu', assignment_id: 'm5', deadline_change_id: null, type: 'new_assignment', message: 'New assignment published: Quiz 4', is_read: true, created_at: dayAt(-1, 10, 0) },
      { id: 'n4', recipient_id: 'u-stu', assignment_id: 'm3', deadline_change_id: null, type: 'graded', message: 'Graded: Quiz 3: Neural networks (86/100)', is_read: true, created_at: dayAt(-10, 11, 0) },
    ],
    assignment_files: [],
    submissions: HANDED_IN.map(([id, daysBefore, , late]) => {
      const due = new Date(String(assignments.find((x) => x.id === id)?.current_deadline))
      due.setDate(due.getDate() - daysBefore)
      return {
        id: `sub-${id}`, assignment_id: id, student_id: 'u-stu', attempt: 1, link: null, is_late: late,
        summary: id === 'm3' ? 'Answers to all five questions, with derivations for Q3.' : '', submitted_at: due.toISOString(),
      }
    }),
    submission_files: [],
    grades: HANDED_IN.filter(([, , marks]) => marks !== null).map(([id, , marks]) => ({
      id: `g-${id}`, assignment_id: id, student_id: 'u-stu', submission_id: `sub-${id}`, marks,
      feedback: id === 'm3' ? 'Clear derivations. Revisit the vanishing-gradient question.' : 'Good work.',
      graded_by: 'u-inst', graded_at: dayAt(-10, 11, 0), returned_at: dayAt(-10, 11, 0),
    })),
  }
  addRiverside(data)
  // Join dates for the class list: spread over the first weeks of term.
  data.enrollments.forEach((e) => { e.enrolled_at ??= dayAt(-50 + (hash(String(e.id)) % 14), 10, 15) })
  return data
}

/** Small stable hash, so generated marks and dates are the same on every load. */
function hash(text: string): number {
  let h = 0
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0
  return Math.abs(h)
}

/**
 * Riverside University showcase, matching the last block of supabase/seed.sql: three teachers with pages,
 * five courses, and four students who each take courses from several teachers.
 */
function addRiverside(data: Record<string, Row[]>) {
  const now = new Date().toISOString()
  const P = (id: string, full_name: string, email: string, role: string, created: number) => ({
    id, full_name, email, role, status: 'active', institution_id: 'i-river', created_at: dayAt(created, 9, 0),
  })
  data.profiles.push(
    P('u-uins4', 'Dr. Sana Ahmed', 'uniteacher2@demo.edu', 'instructor', -19),
    P('u-uins5', 'Prof. Daniel Kim', 'uniteacher3@demo.edu', 'instructor', -19),
    P('u-ustu1', 'Aisha Khan', 'unistudent1@demo.edu', 'student', -14),
    P('u-ustu2', 'Ben Carter', 'unistudent2@demo.edu', 'student', -13),
    P('u-ustu3', 'Sofia Rossi', 'unistudent3@demo.edu', 'student', -12),
  )
  const C = (id: string, teacher: string, name: string, code: string, enroll: string, description: string, schedule: string) => ({
    id, instructor_id: teacher, name, course_code: code, enrollment_code: enroll, archived: false, created_at: dayAt(-40),
    description, schedule, show_on_page: true,
  })
  data.courses.push(
    C('c6', 'u-uins', 'Algorithms', 'CS310', 'ALG310RV', 'Sorting, graphs, greedy methods and dynamic programming.', 'Tue & Thu 11:00-12:30'),
    C('c7', 'u-uins4', 'Database Systems', 'CS305', 'DB305RVU', 'Relational design, SQL, normalization and transactions, with a course project.', 'Mon & Wed 13:00-14:30'),
    C('c8', 'u-uins4', 'Web Development', 'CS360', 'WEB360RV', 'HTML, CSS, JavaScript and React, building a real app step by step.', 'Fri 10:00-13:00'),
    C('c9', 'u-uins5', 'Software Engineering', 'CS340', 'SE340RVU', 'Requirements, design, testing and teamwork in a term-long project.', 'Tue 14:00-17:00'),
  )
  // [id, course, title, days from today, hour, minute, instructions]
  const A: [string, string, string, number, number, number, string][] = [
    ['ds0', 'c5', 'Quiz 1: Big-O and recursion', -16, 23, 59, 'Ten short questions on complexity and recursive functions.'],
    ['ds1', 'c5', 'Lab 0: Arrays and strings', -9, 23, 59, 'Solve the five warm-up problems and include your tests.'],
    ['ds4', 'c5', 'Midterm project: Text indexer', 22, 23, 59, 'Build a word index for a large text file using a hash table and a BST.'],
    ['al1', 'c6', 'Problem set 1: Sorting', -14, 23, 59, 'Prove the bounds and implement merge sort and quicksort.'],
    ['al2', 'c6', 'Problem set 2: Graphs', -4, 23, 59, 'BFS, DFS and shortest paths on the given graphs.'],
    ['al3', 'c6', 'Problem set 3: Dynamic programming', 6, 23, 59, 'Knapsack, edit distance and longest common subsequence.'],
    ['al4', 'c6', 'Final exam practice quiz', 25, 10, 0, 'A timed practice quiz covering the whole course.'],
    ['db1', 'c7', 'ER diagram for a library', -17, 23, 59, 'Model members, books, loans and fines as an ER diagram.'],
    ['db2', 'c7', 'SQL queries lab', -6, 23, 59, 'Write the twelve queries on the sample university database.'],
    ['db3', 'c7', 'Normalization worksheet', 3, 23, 59, 'Bring the given tables to 3NF and explain each step.'],
    ['db4', 'c7', 'Mini project: Course database', 19, 23, 59, 'Design, build and query a database for course registration.'],
    ['wb1', 'c8', 'Portfolio page in HTML and CSS', -12, 23, 59, 'A responsive one-page portfolio, no frameworks.'],
    ['wb2', 'c8', 'JavaScript quiz', 2, 10, 0, 'Closures, promises and the DOM.'],
    ['wb3', 'c8', 'React to-do app', 14, 23, 59, 'A to-do app with filters and local storage.'],
    ['se1', 'c9', 'Team charter', -19, 23, 59, 'Roles, meeting times and how your team makes decisions.'],
    ['se2', 'c9', 'Requirements document', -7, 23, 59, 'User stories, use cases and acceptance criteria for your project.'],
    ['se3', 'c9', 'Design review slides', 5, 14, 0, 'Architecture and key design decisions, ten slides at most.'],
    ['se4', 'c9', 'Sprint 1 demo', 20, 14, 0, 'A five-minute demo of your first working features.'],
  ]
  for (const [id, course, title, off, h, m, description] of A) {
    data.assignments.push({
      id, course_id: course, title, description, current_deadline: dayAt(off, h, m), created_at: dayAt(Math.min(off - 14, -1), 9, 0),
      ...ASSIGNMENT_DEFAULTS,
    })
  }
  const teacherOf: Record<string, string> = { c5: 'u-uins', c6: 'u-uins', c7: 'u-uins4', c8: 'u-uins4', c9: 'u-uins5' }
  const enrol: [string, string][] = [
    ['u-ustu', 'c7'], ['u-ustu', 'c9'], ['u-ustu', 'c4'],
    ['u-ustu1', 'c5'], ['u-ustu1', 'c7'], ['u-ustu1', 'c9'], ['u-ustu1', 'c8'],
    ['u-ustu2', 'c5'], ['u-ustu2', 'c6'], ['u-ustu2', 'c9'],
    ['u-ustu3', 'c7'], ['u-ustu3', 'c6'], ['u-ustu3', 'c9'], ['u-ustu3', 'c8'],
  ]
  enrol.forEach(([student, course], i) => data.enrollments.push({ id: `er${i}`, student_id: student, course_id: course }))
  const studentsIn = (course: string) => data.enrollments.filter((e) => e.course_id === course).map((e) => String(e.student_id))

  const notify = (recipient: string, assignment: string, type: string, message: string, is_read: boolean, created_at: string, change: string | null = null) =>
    data.notifications.push({ id: `rn${data.notifications.length}`, recipient_id: recipient, assignment_id: assignment, deadline_change_id: change, type, message, is_read, created_at })
  const FEEDBACK = ['Good work.', 'Well structured and clear.', 'Solid. Check the edge cases.', 'Excellent, well done.']

  // Handed-in work: Ben missed the requirements document and Sofia problem set 2;
  // Sofia handed in the ER diagram and Aisha lab 0 a day late.
  for (const [id, course, title, off] of A) {
    if (off >= 0) continue
    for (const student of studentsIn(course)) {
      if ((id === 'se2' && student === 'u-ustu2') || (id === 'al2' && student === 'u-ustu3')) continue
      const due = new Date(dayAt(off))
      const at = new Date(due)
      at.setDate(at.getDate() - (hash(id + student) % 3))
      at.setHours(at.getHours() - 4)
      if (id === 'db1' && student === 'u-ustu3') at.setTime(new Date(dayAt(off + 1, 15, 20)).getTime())
      if (id === 'ds1' && student === 'u-ustu1') at.setTime(new Date(dayAt(off + 1, 10, 5)).getTime())
      const sub = `rs-${id}-${student}`
      data.submissions.push({ id: sub, assignment_id: id, student_id: student, attempt: 1, summary: '', link: null, is_late: at > due, submitted_at: at.toISOString() })
      data.assignment_progress.push({ id: `rp-${id}-${student}`, student_id: student, assignment_id: id, status: 'completed' })
      if (off <= -9) {
        const marks = 62 + (hash(student + id) % 37)
        const graded = new Date(at.getTime() + 4 * 864e5).toISOString()
        data.grades.push({
          id: `rg-${id}-${student}`, assignment_id: id, student_id: student, submission_id: sub, marks,
          feedback: FEEDBACK[hash(id + student) % 4], graded_by: teacherOf[course], graded_at: graded, returned_at: graded,
        })
        notify(student, id, 'graded', `Graded: ${title} (${marks}/100)`, off <= -14, graded)
      }
    }
  }
  for (const id of ['db3', 'wb2', 'se3', 'al3']) {
    const course = A.find((a) => a[0] === id)![1]
    for (const student of studentsIn(course)) {
      if (hash(id + student) % 2 === 0) data.assignment_progress.push({ id: `rp-${id}-${student}`, student_id: student, assignment_id: id, status: 'in_progress' })
    }
  }

  // Dr. Ahmed moved the normalization worksheet from +1 to +3 days.
  const moved = new Date(Date.now() - 5 * 3600e3).toISOString()
  data.deadline_changes.push({
    id: 'rd1', assignment_id: 'db3', previous_deadline: dayAt(1), new_deadline: dayAt(3), changed_by: 'u-uins4',
    reason: 'Two extra days after the lab session ran over.', changed_at: moved,
  })
  for (const s of studentsIn('c7')) notify(s, 'db3', 'deadline_changed', 'Deadline changed: Normalization worksheet', false, moved, 'rd1')
  for (const s of studentsIn('c8')) notify(s, 'wb2', 'reminder', 'Reminder: JavaScript quiz is due within 2 days', false, new Date(Date.now() - 2 * 3600e3).toISOString())
  for (const id of ['ds4', 'db4', 'se4', 'al4']) {
    const [, course, title] = A.find((a) => a[0] === id)!
    for (const s of studentsIn(course)) notify(s, id, 'new_assignment', `New assignment published: ${title}`, id === 'ds4', dayAt(-1, 10, 0))
  }

  data.teacher_pages.push(
    {
      id: 'tp-okafor', instructor_id: 'u-uins', slug: 'david-okafor', title: 'Professor of Computer Science, Riverside University',
      headline: 'Data structures and algorithms, taught by building things',
      bio: 'I teach the core programming courses at Riverside. Labs every week, short quizzes, and a project you will be proud to show. Request to join a course below and I will approve you.',
      office_hours: 'Mon 14:00-16:00, Room B210', contact_email: 'uniteacher@demo.edu', show_email: true, accent: 'blue', published: true, updated_at: now,
    },
    {
      id: 'tp-ahmed', instructor_id: 'u-uins4', slug: 'sana-ahmed', title: 'Associate Professor, Department of Computing',
      headline: 'Databases and the modern web',
      bio: 'From your first SELECT to a full web app: my courses are hands-on, with real datasets and small weekly tasks. Request to join below.',
      office_hours: 'Wed 15:00-17:00, Room C105', contact_email: 'uniteacher2@demo.edu', show_email: true, accent: 'teal', published: true, updated_at: now,
    },
    {
      id: 'tp-kim', instructor_id: 'u-uins5', slug: 'daniel-kim', title: 'Professor of Software Engineering',
      headline: 'Build software the way real teams do',
      bio: 'In Software Engineering you work in a team on one project all term: requirements, design, sprints and demos. Request to join and I will add you to a team.',
      office_hours: 'Thu 10:00-12:00, Room B118', contact_email: 'uniteacher3@demo.edu', show_email: false, accent: 'orange', published: true, updated_at: now,
    },
  )
  data.join_requests.push(
    { id: 'rj1', course_id: 'c7', student_id: 'u-ustu2', status: 'pending', created_at: new Date(Date.now() - 6 * 3600e3).toISOString(), decided_at: null },
    { id: 'rj2', course_id: 'c5', student_id: 'u-ustu3', status: 'pending', created_at: new Date(Date.now() - 2 * 3600e3).toISOString(), decided_at: null },
  )
}
