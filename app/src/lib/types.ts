export type Role = 'student' | 'instructor' | 'institution_admin' | 'admin'
export type AccountStatus = 'active' | 'pending' | 'rejected'
export type ProgressStatus = 'pending' | 'in_progress' | 'completed'

export interface Profile {
  id: string
  full_name: string
  email: string
  role: Role
  status: AccountStatus
  created_at?: string
  /** Set for accounts that belong to an institution; null for individual teachers and students. */
  institution_id?: string | null
}

export interface Institution {
  id: string
  name: string
  code: string
  status: AccountStatus
  created_at: string
}

export interface Course {
  id: string
  instructor_id: string
  name: string
  course_code: string
  enrollment_code: string
  archived: boolean
  /** Shown on the instructor's public page. */
  description: string
  schedule: string
  show_on_page: boolean
}

export type PageAccent = 'violet' | 'teal' | 'orange' | 'blue'

/** An instructor's own page settings (the teacher_pages row). */
export interface TeacherPageRow {
  instructor_id: string
  slug: string
  title: string
  headline: string
  bio: string
  office_hours: string
  contact_email: string
  show_email: boolean
  accent: PageAccent
  published: boolean
}

/** What get_teacher_page() returns: only the public parts of a page. */
export interface PublicTeacherPage {
  slug: string
  name: string
  /** The teacher's institution, or '' for an individual teacher. */
  institution: string
  title: string
  headline: string
  bio: string
  office_hours: string
  contact_email: string
  accent: PageAccent
  courses: PublicCourse[]
}

export interface PublicCourse {
  id: string
  name: string
  course_code: string
  description: string
  schedule: string
  /** The signed-in student's standing; null when logged out or not joined. */
  my_status: 'enrolled' | 'pending' | 'approved' | 'declined' | null
}

export interface JoinRequest {
  id: string
  course_id: string
  student_id: string
  status: 'pending' | 'approved' | 'declined'
  created_at: string
  decided_at: string | null
}

export type SubmissionType = 'file' | 'link' | 'file_and_link'

export interface Assignment {
  id: string
  course_id: string
  title: string
  description: string
  current_deadline: string
  created_at: string
  total_marks: number
  submission_type: SubmissionType
  /** Lower-case extensions without the dot. Empty means any file type. */
  allowed_extensions: string[]
  max_file_mb: number
  max_files: number
  summary_required: boolean
  allow_late: boolean
}

export interface AssignmentFile {
  id: string
  assignment_id: string
  path: string
  name: string
  size: number
  uploaded_at: string
}

export interface SubmissionFile {
  id: string
  submission_id: string
  path: string
  name: string
  size: number
}

export interface Submission {
  id: string
  assignment_id: string
  student_id: string
  attempt: number
  summary: string
  link: string | null
  is_late: boolean
  submitted_at: string
  submission_files: SubmissionFile[]
}

export interface Grade {
  id: string
  assignment_id: string
  student_id: string
  submission_id: string | null
  marks: number
  feedback: string
  graded_by: string
  graded_at: string
  returned_at: string | null
}

export interface DeadlineChange {
  id: string
  assignment_id: string
  previous_deadline: string
  new_deadline: string
  changed_by: string
  reason: string | null
  changed_at: string
}

export interface AssignmentProgress {
  id: string
  student_id: string
  assignment_id: string
  status: ProgressStatus
}

export interface Notification {
  id: string
  recipient_id: string
  assignment_id: string | null
  type: string
  message: string
  is_read: boolean
  created_at: string
}