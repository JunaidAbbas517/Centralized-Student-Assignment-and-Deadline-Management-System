import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext'
import Layout from './components/Layout'
import { Card } from './components/ui'
import { isConfigured } from './lib/supabase'
import AssignmentDetail from './pages/AssignmentDetail'
import Assignments from './pages/Assignments'
import History from './pages/History'
import CalendarPage from './pages/Calendar'
import CourseDetail from './pages/CourseDetail'
import Courses from './pages/Courses'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Notifications from './pages/Notifications'
import Account from './pages/Account'
import ResetPassword from './pages/ResetPassword'
import PendingApproval from './pages/PendingApproval'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminInstitutions from './pages/admin/AdminInstitutions'
import InstitutionDashboard from './pages/admin/InstitutionDashboard'
import MyPage from './pages/MyPage'
import JoinCourse from './pages/public/JoinCourse'
import TeacherPage from './pages/public/TeacherPage'
import Landing from './pages/public/Landing'
import { readPendingJoin } from './lib/teacherPage'

function Splash({ text }: { text: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center" role="status">
      <p className="font-mono text-xs uppercase tracking-[0.1em] text-slate-500">{text}</p>
    </div>
  )
}

function Gate() {
  const { session, profile, loading, recovering } = useAuth()
  const { pathname } = useLocation()
  if (loading) return <Splash text="Loading…" />
  // Logged-out visitors see the landing page at the root, and the login screen everywhere else
  // (#/login, #/register/teacher, #/register/institution, or any app page they tried to open).
  // Re-key so opening #/register/teacher always starts on teacher sign-up.
  if (!session) return pathname === '/' ? <Landing /> : <Login key={pathname.startsWith('/register/') ? pathname : 'login'} />
  if (recovering) return <ResetPassword />
  if (!profile) return <Splash text="Loading your profile…" />
  if ((profile.role === 'instructor' || profile.role === 'institution_admin') && profile.status !== 'active') return <PendingApproval />
  // A student who signed up from a join link and confirmed by email finishes joining here.
  const pendingJoin = profile.role === 'student' ? readPendingJoin() : null
  if (pendingJoin) return <Navigate to={`/t/${pendingJoin.slug}/join/${pendingJoin.courseId}`} replace />
  if (profile.role === 'admin') {
    return (
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="instructors" element={<AdminUsers key="pending" initial="pending" />} />
          <Route path="users" element={<AdminUsers key="all" initial="all" />} />
          <Route path="institutions" element={<AdminInstitutions />} />
          <Route path="account" element={<Account />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    )
  }
  if (profile.role === 'institution_admin') {
    return (
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<InstitutionDashboard />} />
          <Route path="teachers" element={<AdminUsers key="pending" initial="pending" scope="institution" />} />
          <Route path="people" element={<AdminUsers key="all" initial="all" scope="institution" />} />
          <Route path="account" element={<Account />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    )
  }
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="account" element={<Account />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/:id" element={<CourseDetail />} />
        <Route path="assignments/:id" element={<AssignmentDetail />} />
        <Route path="assignments" element={<Assignments />} />
        <Route path="history" element={<History />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="notifications" element={<Notifications />} />
        {profile.role === 'instructor' && <Route path="my-page" element={<MyPage />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  if (!isConfigured) {
    return (
      <div className="p-6">
        <Card>
          <h1 className="mb-2 text-lg font-bold">Supabase is not configured</h1>
          <p className="text-sm">
            Copy <code>.env.example</code> to <code>.env</code> and set <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code>, then restart the dev server.
          </p>
        </Card>
      </div>
    )
  }
  // HashRouter keeps routing working on GitHub Pages without server-side rewrites.
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          {/* Teacher pages are public: they work logged in or out. */}
          <Route path="/t/:slug" element={<TeacherPage />} />
          <Route path="/t/:slug/join/:courseId" element={<JoinCourse />} />
          <Route path="*" element={<Gate />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  )
}
