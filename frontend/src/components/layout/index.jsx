import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Users, Camera, History, Download, LogOut,
  Sun, Moon, ChevronRight, GraduationCap,
  BookOpen, BarChart3, User, Brain
} from 'lucide-react'
import { useAuth } from '../../hooks'
import { useDispatch } from 'react-redux'

// ─── Navbar ──────────────────────────────────────────────────────────────────

export function Navbar() {
  const { user, userType, isLoggedIn, logout } = useAuth()
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <nav className="fixed top-0 inset-x-0 z-40 glass border-b border-primary-100/60 dark:border-gray-700/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center shadow-md group-hover:shadow-primary-300 transition-shadow">
              <Brain className="w-4 h-4 text-white" />
            </div>
            <span className="font-heading font-bold text-xl text-gradient">AttendAI</span>
          </Link>

          {/* Right side */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDark((d) => !d)}
              className="p-2 rounded-xl hover:bg-primary-50 text-gray-500 hover:text-primary-600 transition-all"
              aria-label="Toggle dark mode"
            >
              {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {isLoggedIn && user ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary-50 rounded-xl border border-primary-100">
                  {user.profile_picture_url ? (
                    <img src={user.profile_picture_url} alt="" className="w-6 h-6 rounded-full object-cover" />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center">
                      <span className="text-white text-xs font-bold">
                        {(user.name || user.faculty_name || '?')[0].toUpperCase()}
                      </span>
                    </div>
                  )}
                  <span className="text-sm font-medium text-gray-700 max-w-[120px] truncate">
                    {user.name || user.faculty_name}
                  </span>
                </div>
                <button
                  onClick={logout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/faculty/login" className="btn-ghost text-sm">Login</Link>
                <Link to="/student/register" className="btn-primary text-sm">Get Started</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

const facultyNav = [
  { to: '/faculty/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/faculty/students', icon: Users, label: 'Students' },
  { to: '/faculty/attendance/take', icon: Camera, label: 'Take Attendance' },
  { to: '/faculty/attendance/history', icon: History, label: 'History' },
  { to: '/faculty/export', icon: Download, label: 'Export' },
  { to: '/faculty/profile', icon: User, label: 'My Profile' },
]

const studentNav = [
  { to: '/student/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/student/attendance', icon: BookOpen, label: 'My Attendance' },
  { to: '/student/profile', icon: User, label: 'My Profile' },
]

export function Sidebar({ userType }) {
  const location = useLocation()
  const { logout, user } = useAuth()
  const navItems = userType === 'faculty' ? facultyNav : studentNav
  const [collapsed, setCollapsed] = useState(false)

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ duration: 0.2 }}
      className="fixed left-0 top-16 h-[calc(100vh-4rem)] bg-white dark:bg-gray-900 border-r border-border dark:border-gray-800 flex flex-col z-30 shadow-sm overflow-hidden"
    >
      {/* Toggle */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="absolute top-4 -right-3 w-6 h-6 bg-white dark:bg-gray-800 border border-border dark:border-gray-700 rounded-full flex items-center justify-center shadow-sm hover:bg-primary-50 transition-colors z-10"
      >
        <ChevronRight className={`w-3 h-3 text-gray-400 transition-transform ${collapsed ? '' : 'rotate-180'}`} />
      </button>

      {/* User info */}
      <div className="p-4 border-b border-border dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center flex-shrink-0 shadow">
            {user?.profile_picture_url ? (
              <img src={user.profile_picture_url} alt="" className="w-9 h-9 rounded-xl object-cover" />
            ) : (
              <span className="text-white text-sm font-bold">
                {(user?.name || user?.faculty_name || '?')[0]?.toUpperCase()}
              </span>
            )}
          </div>
          {!collapsed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="overflow-hidden">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                {user?.name || user?.faculty_name}
              </p>
              <p className="text-xs text-gray-400 capitalize">{userType}</p>
            </motion.div>
          )}
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-thin">
        {navItems.map(({ to, icon: Icon, label }) => {
          const active = location.pathname === to || location.pathname.startsWith(to + '/')
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                active
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-gray-400'
              }`}
            >
              <Icon className={`w-5 h-5 flex-shrink-0 ${active ? 'text-primary-600' : ''}`} />
              {!collapsed && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm font-medium truncate">
                  {label}
                </motion.span>
              )}
              {active && !collapsed && (
                <motion.div
                  layoutId="sidebar-indicator"
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-600"
                />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-border dark:border-gray-800">
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="text-sm font-medium">Logout</span>}
        </button>
      </div>
    </motion.aside>
  )
}

// ─── DashboardLayout ─────────────────────────────────────────────────────────

export function DashboardLayout({ children, userType }) {
  return (
    <div className="min-h-screen bg-bg dark:bg-gray-950">
      <Navbar />
      <Sidebar userType={userType} />
      <main className="pt-16 pl-[72px] md:pl-60 transition-all duration-200">
        <div className="max-w-7xl mx-auto p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
