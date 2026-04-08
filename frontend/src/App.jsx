import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

import Landing from './pages/Landing'
import { FacultyLogin, FacultyRegister, StudentLogin, StudentRegister } from './pages/auth'
import VerifyEmail from './pages/auth/VerifyEmail'
import FacultyDashboard from './pages/faculty/FacultyDashboard'
import Students from './pages/faculty/Students'
import TakeAttendance from './pages/faculty/TakeAttendance'
import { AttendanceHistory, SessionDetail } from './pages/faculty/AttendanceHistory'
import Export from './pages/faculty/Export'
import FacultyProfile from './pages/faculty/FacultyProfile'
import { StudentDashboard, MyAttendance } from './pages/student'
import StudentProfile from './pages/student/StudentProfile'
import AdminPage from './pages/admin/AdminPage'

function ProtectedRoute({ children, requiredType }) {
  const { isLoggedIn, userType } = useSelector((s) => s.auth)
  if (!isLoggedIn) return <Navigate to="/" replace />
  if (requiredType && userType !== requiredType) {
    return <Navigate to={userType === 'faculty' ? '/faculty/dashboard' : '/student/dashboard'} replace />
  }
  return children
}

function PublicOnly({ children }) {
  const { isLoggedIn, userType } = useSelector((s) => s.auth)
  if (isLoggedIn) return <Navigate to={userType === 'faculty' ? '/faculty/dashboard' : '/student/dashboard'} replace />
  return children
}

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isLoggedIn, userType } = useSelector((s) => s.auth)

  useEffect(() => {
    const handler = (e) => {
      if (!isLoggedIn || !e.altKey) return
      if (userType === 'faculty') {
        if (e.key === 'n') { e.preventDefault(); navigate('/faculty/attendance/take') }
        if (e.key === 'e') { e.preventDefault(); navigate('/faculty/export') }
        if (e.key === 's') {
          e.preventDefault()
          document.querySelector('input[placeholder*="earch"]')?.focus()
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isLoggedIn, userType, navigate])

  return (
    <Routes location={location}>
      <Route path="/" element={<Landing />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/faculty/login"    element={<PublicOnly><FacultyLogin /></PublicOnly>} />
      <Route path="/faculty/register" element={<PublicOnly><FacultyRegister /></PublicOnly>} />
      <Route path="/student/login"    element={<PublicOnly><StudentLogin /></PublicOnly>} />
      <Route path="/student/register" element={<StudentRegister />} />
      <Route path="/faculty/dashboard"              element={<ProtectedRoute requiredType="faculty"><FacultyDashboard /></ProtectedRoute>} />
      <Route path="/faculty/students"               element={<ProtectedRoute requiredType="faculty"><Students /></ProtectedRoute>} />
      <Route path="/faculty/attendance/take"        element={<ProtectedRoute requiredType="faculty"><TakeAttendance /></ProtectedRoute>} />
      <Route path="/faculty/attendance/history"     element={<ProtectedRoute requiredType="faculty"><AttendanceHistory /></ProtectedRoute>} />
      <Route path="/faculty/attendance/session/:id" element={<ProtectedRoute requiredType="faculty"><SessionDetail /></ProtectedRoute>} />
      <Route path="/faculty/export"                 element={<ProtectedRoute requiredType="faculty"><Export /></ProtectedRoute>} />
      <Route path="/faculty/profile"                element={<ProtectedRoute requiredType="faculty"><FacultyProfile /></ProtectedRoute>} />
      <Route path="/student/dashboard"  element={<ProtectedRoute requiredType="student"><StudentDashboard /></ProtectedRoute>} />
      <Route path="/student/attendance" element={<ProtectedRoute requiredType="student"><MyAttendance /></ProtectedRoute>} />
      <Route path="/student/profile"    element={<ProtectedRoute requiredType="student"><StudentProfile /></ProtectedRoute>} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
