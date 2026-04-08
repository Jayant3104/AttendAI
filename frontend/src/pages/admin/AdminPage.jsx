import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield, Users, GraduationCap, Camera, Trash2, LogOut,
  CheckCircle, XCircle, RefreshCw, ToggleLeft, ToggleRight,
  AlertTriangle, BarChart3, Lock, Unlock, Database,
  Eye, EyeOff, Brain, Key, BookOpen, Plus, Edit2, Save, X
} from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import { formatDate } from '../../utils'
import { BRANCHES, SUBJECTS } from '../../utils/curriculum'
import toast from 'react-hot-toast'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4"
    >
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white bg-gradient-to-br ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </motion.div>
  )
}

function ConfirmBtn({ label, onClick, variant = 'danger', icon: Icon, loading }) {
  const [confirming, setConfirming] = useState(false)
  const styles = {
    danger: 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200',
    warning: 'bg-orange-50 text-orange-600 hover:bg-orange-100 border border-orange-200',
    success: 'bg-green-50 text-green-600 hover:bg-green-100 border border-green-200',
  }
  return confirming ? (
    <span className="flex items-center gap-1">
      <button
        onClick={() => { setConfirming(false); onClick() }}
        className="px-2 py-1 text-xs rounded-lg bg-red-500 text-white hover:bg-red-600"
      >
        Confirm
      </button>
      <button
        onClick={() => setConfirming(false)}
        className="px-2 py-1 text-xs rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
      >
        Cancel
      </button>
    </span>
  ) : (
    <button
      onClick={() => setConfirming(true)}
      disabled={loading}
      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${styles[variant]}`}
    >
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {label}
    </button>
  )
}

function Badge({ active, verified, label }) {
  if (label) {
    const colors = {
      done: 'bg-green-100 text-green-700',
      processing: 'bg-blue-100 text-blue-700',
      pending: 'bg-yellow-100 text-yellow-700',
      failed: 'bg-red-100 text-red-700',
    }
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[label] || 'bg-gray-100 text-gray-600'}`}>{label}</span>
  }
  if (verified !== undefined)
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${verified ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{verified ? 'Verified' : 'Unverified'}</span>
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{active ? 'Active' : 'Inactive'}</span>
}

// ─── Admin Login ──────────────────────────────────────────────────────────────

function AdminLogin({ onLogin }) {
  const [form, setForm] = useState({ username: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await adminApi.login(form)
      toast.success('Welcome, Admin!')
      onLogin(data.user)
    } catch {
      toast.error('Invalid admin credentials')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-slate-800 to-gray-900 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 shadow-lg mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Admin Portal</h1>
          <p className="text-gray-400 text-sm mt-1">AttendAI System Administration</p>
        </div>

        <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 shadow-2xl">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Username</label>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400"
                placeholder="admin"
                required
              />
            </div>
            <div className="relative">
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Password</label>
              <input
                type={showPw ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-9 text-gray-400 hover:text-white"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-gradient-to-r from-red-500 to-rose-600 text-white font-semibold rounded-xl hover:from-red-600 hover:to-rose-700 transition-all shadow-md disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-4 p-3 bg-white/5 rounded-xl border border-white/10">
            <p className="text-xs text-gray-400 font-medium mb-1">Default credentials:</p>
            <p className="text-xs text-gray-300">Username: <span className="text-white font-mono">admin</span></p>
            <p className="text-xs text-gray-300">Password: <span className="text-white font-mono">Admin@1234</span></p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

// ─── Faculty Tab ──────────────────────────────────────────────────────────────

function FacultyTab() {
  const [faculty, setFaculty] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    const { data } = await adminApi.getFaculty()
    setFaculty(data)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const action = async (fn, successMsg) => {
    try {
      await fn()
      toast.success(successMsg)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Action failed')
    }
  }

  const filtered = faculty.filter(f =>
    f.faculty_name.toLowerCase().includes(search.toLowerCase()) ||
    f.email.toLowerCase().includes(search.toLowerCase()) ||
    f.faculty_id.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Faculty ({faculty.length})</h2>
        <input
          placeholder="Search by name, email, ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-400 w-64"
        />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {['Faculty', 'ID', 'Department', 'Sessions', 'Status', 'Email', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No faculty found</td></tr>
            ) : filtered.map((f) => (
              <tr key={f.id} className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${!f.is_active ? 'opacity-60' : ''}`}>
                <td className="px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{f.faculty_name}</p>
                    <p className="text-xs text-gray-400">{f.email}</p>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs font-mono text-gray-600">{f.faculty_id}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{f.department}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{f.session_count}</td>
                <td className="px-4 py-3">
                  <Badge active={f.is_active} />
                </td>
                <td className="px-4 py-3">
                  <Badge verified={f.email_verified} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {!f.email_verified && (
                      <button
                        onClick={() => action(() => adminApi.verifyFacultyEmail(f.id), 'Email verified')}
                        className="flex items-center gap-1 px-2 py-1 text-xs rounded-lg bg-green-50 text-green-600 hover:bg-green-100 border border-green-200"
                      >
                        <CheckCircle className="w-3 h-3" /> Verify
                      </button>
                    )}
                    <button
                      onClick={() => action(() => adminApi.toggleFacultyActive(f.id), `Faculty ${f.is_active ? 'deactivated' : 'activated'}`)}
                      className={`flex items-center gap-1 px-2 py-1 text-xs rounded-lg border transition-all ${f.is_active ? 'bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-100' : 'bg-green-50 text-green-600 border-green-200 hover:bg-green-100'}`}
                    >
                      {f.is_active ? <ToggleRight className="w-3 h-3" /> : <ToggleLeft className="w-3 h-3" />}
                      {f.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => action(() => adminApi.resetFacultyPassword(f.id), 'Password reset to Faculty@1234')}
                      className="flex items-center gap-1 px-2 py-1 text-xs rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200"
                    >
                      <Key className="w-3 h-3" /> Reset PW
                    </button>
                    <ConfirmBtn
                      label="Delete"
                      icon={Trash2}
                      variant="danger"
                      onClick={() => action(() => adminApi.deleteFaculty(f.id), 'Faculty deleted')}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Students Tab ─────────────────────────────────────────────────────────────

function StudentsTab() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    const { data } = await adminApi.getStudents()
    setStudents(data)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const action = async (fn, msg) => {
    try { await fn(); toast.success(msg); load() }
    catch (err) { toast.error(err.response?.data?.detail || 'Failed') }
  }

  const filtered = students.filter(s =>
    s.full_name.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase()) ||
    s.university_number.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Students ({students.length})</h2>
        <input
          placeholder="Search by name, email, ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-400 w-64"
        />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {['Student', 'Univ. No.', 'Course', 'Year/Sem', 'Records', 'Status', 'Face', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No students found</td></tr>
            ) : filtered.map((s) => (
              <tr key={s.id} className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${!s.is_active ? 'opacity-60' : ''}`}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                      {s.profile_picture_url
                        ? <img src={s.profile_picture_url} className="w-8 h-8 rounded-full object-cover" alt="" />
                        : <span className="text-indigo-700 text-xs font-bold">{s.full_name[0]}</span>
                      }
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{s.full_name}</p>
                      <p className="text-xs text-gray-400">{s.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs font-mono text-gray-600">{s.university_number}</td>
                <td className="px-4 py-3 text-xs text-gray-600 max-w-32 truncate">{s.course}</td>
                <td className="px-4 py-3 text-xs text-gray-600">{s.year} / {s.semester}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{s.attendance_records}</td>
                <td className="px-4 py-3"><Badge verified={s.email_verified} /></td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-medium ${s.has_face_embedding ? 'text-green-600' : 'text-red-500'}`}>
                    {s.has_face_embedding ? '✓ Set' : '✗ None'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {!s.email_verified && (
                      <button
                        onClick={() => action(() => adminApi.verifyStudentEmail(s.id), 'Email verified')}
                        className="flex items-center gap-1 px-2 py-1 text-xs rounded-lg bg-green-50 text-green-600 hover:bg-green-100 border border-green-200"
                      >
                        <CheckCircle className="w-3 h-3" /> Verify
                      </button>
                    )}
                    <button
                      onClick={() => action(() => adminApi.toggleStudentActive(s.id), `Student ${s.is_active ? 'deactivated' : 'activated'}`)}
                      className={`flex items-center gap-1 px-2 py-1 text-xs rounded-lg border ${s.is_active ? 'bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-100' : 'bg-green-50 text-green-600 border-green-200 hover:bg-green-100'}`}
                    >
                      {s.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <ConfirmBtn
                      label="Delete"
                      icon={Trash2}
                      variant="danger"
                      onClick={() => action(() => adminApi.deleteStudent(s.id), 'Student deleted')}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Sessions Tab ─────────────────────────────────────────────────────────────

function SessionsTab() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    const { data } = await adminApi.getSessions()
    setSessions(data)
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const action = async (fn, msg) => {
    try { await fn(); toast.success(msg); load() }
    catch (err) { toast.error(err.response?.data?.detail || 'Failed') }
  }

  const filtered = sessions.filter(s =>
    s.subject.toLowerCase().includes(search.toLowerCase()) ||
    s.course.toLowerCase().includes(search.toLowerCase()) ||
    s.faculty_name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-lg font-bold text-gray-900">Sessions ({sessions.length})</h2>
        <div className="flex items-center gap-2">
          <input
            placeholder="Search by subject, course, faculty..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-400 w-64"
          />
          <ConfirmBtn
            label="Delete All Sessions"
            icon={Trash2}
            variant="danger"
            onClick={() => action(() => adminApi.deleteAllSessions(), 'All sessions deleted')}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {['Date', 'Subject', 'Course', 'Faculty', 'Present', 'Absent', 'Status', 'Locked', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">No sessions found</td></tr>
            ) : filtered.map((s) => (
              <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 text-xs text-gray-600">{formatDate(s.date)}</td>
                <td className="px-4 py-3 text-sm font-semibold text-gray-900">{s.subject}</td>
                <td className="px-4 py-3 text-xs text-gray-600 max-w-28 truncate">{s.course}</td>
                <td className="px-4 py-3 text-xs text-gray-600">{s.faculty_name}</td>
                <td className="px-4 py-3 text-sm text-green-600 font-medium">{s.present_count}</td>
                <td className="px-4 py-3 text-sm text-red-500 font-medium">{s.absent_count}</td>
                <td className="px-4 py-3"><Badge label={s.processing_status} /></td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-medium ${s.is_locked ? 'text-red-500' : 'text-green-600'}`}>
                    {s.is_locked ? '🔒 Locked' : '🔓 Open'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <ConfirmBtn
                    label="Delete"
                    icon={Trash2}
                    variant="danger"
                    onClick={() => action(() => adminApi.deleteSession(s.id), 'Session deleted')}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── System Tab ───────────────────────────────────────────────────────────────

function SystemTab() {
  const action = async (fn, msg) => {
    try { await fn(); toast.success(msg) }
    catch (err) { toast.error(err.response?.data?.detail || 'Failed') }
  }

  const dangerActions = [
    {
      icon: Unlock,
      title: 'Unlock All Sessions',
      desc: 'Remove the 24-hour lock from all attendance sessions, allowing overrides again.',
      color: 'border-orange-200 bg-orange-50',
      iconColor: 'text-orange-600 bg-orange-100',
      fn: () => action(() => adminApi.unlockAllSessions(), 'All sessions unlocked'),
      label: 'Unlock All',
      variant: 'warning',
    },
    {
      icon: Database,
      title: 'Clear All Attendance Records',
      desc: 'Permanently delete all attendance records. Sessions are kept but all present/absent data is wiped.',
      color: 'border-red-200 bg-red-50',
      iconColor: 'text-red-600 bg-red-100',
      fn: () => action(() => adminApi.clearAllRecords(), 'All attendance records cleared'),
      label: 'Clear Records',
      variant: 'danger',
    },
  ]

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-900">System Actions</h2>

      <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-amber-800">
          These actions are <strong>irreversible</strong>. All destructive actions require confirmation. Use with extreme caution.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {dangerActions.map(({ icon: Icon, title, desc, color, iconColor, fn, label, variant }) => (
          <div key={title} className={`rounded-2xl border p-5 ${color}`}>
            <div className="flex items-start gap-4 mb-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconColor}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{title}</h3>
                <p className="text-xs text-gray-600 mt-1">{desc}</p>
              </div>
            </div>
            <ConfirmBtn label={label} icon={Icon} variant={variant} onClick={fn} />
          </div>
        ))}
      </div>

      {/* Info card */}
      <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Shield className="w-4 h-4 text-gray-500" /> Admin Credentials
        </h3>
        <div className="space-y-2 text-sm text-gray-600">
          <p>To change the admin password, edit <code className="bg-gray-200 px-1.5 py-0.5 rounded text-xs">backend/app/api/admin.py</code></p>
          <p>Find <code className="bg-gray-200 px-1.5 py-0.5 rounded text-xs">ADMIN_PASSWORD = "Admin@1234"</code> and update it.</p>
          <p className="text-xs text-gray-400 mt-2">Then restart the uvicorn server for changes to take effect.</p>
        </div>
      </div>
    </div>
  )
}


// ─── Curriculum Tab ───────────────────────────────────────────────────────────

function CurriculumTab() {
  const [branches, setBranches] = useState(() =>
    JSON.parse(localStorage.getItem('admin_branches') || 'null') || BRANCHES
  )
  const [subjects, setSubjects] = useState(() =>
    JSON.parse(localStorage.getItem('admin_subjects') || 'null') || SUBJECTS
  )

  // Branch state
  const [newBranch, setNewBranch] = useState({ value: '', label: '' })
  const [editingBranch, setEditingBranch] = useState(null) // { index, value, label }
  const [showAddBranch, setShowAddBranch] = useState(false)

  // Subject state
  const [selectedBranch, setSelectedBranch] = useState('')
  const [selectedSem, setSelectedSem] = useState('')
  const [newSubject, setNewSubject] = useState('')
  const [editingSubject, setEditingSubject] = useState(null) // { key, index }

  const persist = (b, s) => {
    localStorage.setItem('admin_branches', JSON.stringify(b))
    localStorage.setItem('admin_subjects', JSON.stringify(s))
  }

  // ── Branch actions ──────────────────────────────────────────────────────────

  const addBranch = () => {
    const v = newBranch.value.trim().toUpperCase()
    const l = newBranch.label.trim()
    if (!v || !l) { toast.error('Both code and name are required'); return }
    if (branches.find(b => b.value === v)) { toast.error('Branch code already exists'); return }
    const updated = [...branches, { value: v, label: l }]
    setBranches(updated)
    persist(updated, subjects)
    setNewBranch({ value: '', label: '' })
    setShowAddBranch(false)
    toast.success(`Branch "${l}" added`)
  }

  const saveBranchEdit = () => {
    if (!editingBranch) return
    const l = editingBranch.label.trim()
    if (!l) { toast.error('Name required'); return }
    const updated = branches.map((b, i) => i === editingBranch.index ? { ...b, label: l } : b)
    setBranches(updated)
    persist(updated, subjects)
    setEditingBranch(null)
    toast.success('Branch updated')
  }

  const deleteBranch = (index) => {
    const b = branches[index]
    // Remove all subjects for this branch
    const updatedSubjects = { ...subjects }
    Object.keys(updatedSubjects).forEach(k => {
      if (k.startsWith(b.value + '_')) delete updatedSubjects[k]
    })
    const updatedBranches = branches.filter((_, i) => i !== index)
    setBranches(updatedBranches)
    setSubjects(updatedSubjects)
    persist(updatedBranches, updatedSubjects)
    if (selectedBranch === b.value) setSelectedBranch('')
    toast.success(`Branch "${b.label}" deleted`)
  }

  // ── Subject actions ─────────────────────────────────────────────────────────

  const subjectKey = selectedBranch && selectedSem ? `${selectedBranch}_${selectedSem}` : null
  const currentSubjects = subjectKey ? (subjects[subjectKey] || []) : []

  const addSubject = () => {
    const s = newSubject.trim()
    if (!s) { toast.error('Subject name required'); return }
    if (currentSubjects.includes(s)) { toast.error('Subject already exists'); return }
    const updated = { ...subjects, [subjectKey]: [...currentSubjects, s] }
    setSubjects(updated)
    persist(branches, updated)
    setNewSubject('')
    toast.success(`"${s}" added`)
  }

  const saveSubjectEdit = (key, index, value) => {
    const v = value.trim()
    if (!v) { toast.error('Subject name required'); return }
    const list = [...(subjects[key] || [])]
    list[index] = v
    const updated = { ...subjects, [key]: list }
    setSubjects(updated)
    persist(branches, updated)
    setEditingSubject(null)
    toast.success('Subject updated')
  }

  const deleteSubject = (index) => {
    const list = currentSubjects.filter((_, i) => i !== index)
    const updated = { ...subjects, [subjectKey]: list }
    setSubjects(updated)
    persist(branches, updated)
    toast.success('Subject removed')
  }

  const SEMESTERS = ['1st','2nd','3rd','4th','5th','6th','7th','8th']

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Curriculum Manager</h2>
        <p className="text-xs text-gray-400">Changes saved locally and used across the app</p>
      </div>

      {/* ── Branches Section ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-500" />
            Branches ({branches.length})
          </h3>
          <button
            onClick={() => setShowAddBranch(!showAddBranch)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Add Branch
          </button>
        </div>

        {/* Add branch form */}
        {showAddBranch && (
          <div className="px-5 py-4 bg-indigo-50 border-b border-indigo-100 flex items-end gap-3 flex-wrap">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Branch Code</label>
              <input
                placeholder="e.g. ME"
                value={newBranch.value}
                onChange={(e) => setNewBranch({ ...newBranch, value: e.target.value.toUpperCase() })}
                className="px-3 py-2 rounded-xl border border-gray-200 text-sm w-28 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                maxLength={10}
              />
            </div>
            <div className="flex-1 min-w-48">
              <label className="block text-xs font-medium text-gray-600 mb-1">Branch Full Name</label>
              <input
                placeholder="e.g. Mechanical Engineering"
                value={newBranch.label}
                onChange={(e) => setNewBranch({ ...newBranch, label: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
            <button onClick={addBranch} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm hover:bg-indigo-700">
              <Save className="w-3.5 h-3.5" /> Save
            </button>
            <button onClick={() => setShowAddBranch(false)} className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-500">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Branch list */}
        <div className="divide-y divide-gray-50">
          {branches.map((b, i) => (
            <div key={b.value} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors">
              <span className="w-16 text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg text-center flex-shrink-0">{b.value}</span>
              {editingBranch?.index === i ? (
                <>
                  <input
                    value={editingBranch.label}
                    onChange={(e) => setEditingBranch({ ...editingBranch, label: e.target.value })}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-indigo-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    autoFocus
                  />
                  <button onClick={saveBranchEdit} className="p-1.5 rounded-lg bg-green-100 text-green-600 hover:bg-green-200">
                    <Save className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setEditingBranch(null)} className="p-1.5 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm text-gray-800">{b.label}</span>
                  <button
                    onClick={() => setEditingBranch({ index: i, value: b.value, label: b.label })}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <ConfirmBtn label="Delete" icon={Trash2} variant="danger" onClick={() => deleteBranch(i)} />
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Subjects Section ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-3">
            <Database className="w-4 h-4 text-violet-500" />
            Subjects by Branch & Semester
          </h3>
          <div className="flex gap-3 flex-wrap">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Branch</label>
              <select
                value={selectedBranch}
                onChange={(e) => { setSelectedBranch(e.target.value); setSelectedSem('') }}
                className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400 w-52"
              >
                <option value="">Select Branch</option>
                {branches.map((b) => <option key={b.value} value={b.value}>{b.value} — {b.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Semester</label>
              <select
                value={selectedSem}
                onChange={(e) => setSelectedSem(e.target.value)}
                disabled={!selectedBranch}
                className={`px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400 w-44 ${!selectedBranch ? 'opacity-50' : ''}`}
              >
                <option value="">Select Semester</option>
                {SEMESTERS.map((s) => <option key={s} value={s}>{s} Semester</option>)}
              </select>
            </div>
          </div>
        </div>

        {selectedBranch && selectedSem ? (
          <>
            {/* Add subject */}
            <div className="flex items-center gap-3 px-5 py-3 bg-violet-50 border-b border-violet-100">
              <input
                placeholder={`Add subject for ${selectedBranch} — Sem ${selectedSem}...`}
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSubject()}
                className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
              />
              <button
                onClick={addSubject}
                className="flex items-center gap-1.5 px-4 py-2 bg-violet-600 text-white rounded-xl text-sm hover:bg-violet-700 transition-all flex-shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            {/* Subject list */}
            {currentSubjects.length === 0 ? (
              <div className="px-5 py-8 text-center text-gray-400 text-sm">
                No subjects for {selectedBranch} — Semester {selectedSem}. Add one above.
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {currentSubjects.map((s, i) => (
                  <div key={i} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors">
                    <span className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 flex-shrink-0">{i + 1}</span>
                    {editingSubject?.key === subjectKey && editingSubject?.index === i ? (
                      <>
                        <input
                          defaultValue={s}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveSubjectEdit(subjectKey, i, e.target.value)
                            if (e.key === 'Escape') setEditingSubject(null)
                          }}
                          onBlur={(e) => saveSubjectEdit(subjectKey, i, e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-xl border border-violet-300 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                        />
                        <button onClick={() => setEditingSubject(null)} className="p-1.5 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="flex-1 text-sm text-gray-800">{s}</span>
                        <button
                          onClick={() => setEditingSubject({ key: subjectKey, index: i })}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-violet-600 hover:bg-violet-50 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <ConfirmBtn label="Remove" icon={Trash2} variant="danger" onClick={() => deleteSubject(i)} />
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="px-5 py-10 text-center text-gray-400 text-sm">
            Select a branch and semester to manage subjects
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-sm text-amber-800 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <span>Changes are saved in your browser (localStorage) and automatically used in the Take Attendance and Student Register forms. No server restart needed.</span>
      </div>
    </div>
  )
}

// ─── Main Admin Dashboard ─────────────────────────────────────────────────────

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'faculty', label: 'Faculty', icon: Users },
  { id: 'students', label: 'Students', icon: GraduationCap },
  { id: 'sessions', label: 'Sessions', icon: Camera },
  { id: 'curriculum', label: 'Curriculum', icon: BookOpen },
  { id: 'system', label: 'System', icon: Database },
]

function AdminDashboard({ user, onLogout }) {
  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(null)

  useEffect(() => {
    adminApi.getStats().then(({ data }) => setStats(data)).catch(() => {})
  }, [])

  const logout = async () => {
    await adminApi.logout().catch(() => {})
    onLogout()
    toast.success('Logged out')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="fixed top-0 inset-x-0 z-40 bg-gray-900 border-b border-gray-800 h-14 flex items-center px-6 gap-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-red-500 flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-white">AttendAI Admin</span>
          <span className="text-xs text-gray-500 ml-1">System Portal</span>
        </div>
        <div className="flex-1" />
        <span className="text-sm text-gray-400">Logged in as <span className="text-white font-medium">admin</span></span>
        <button
          onClick={logout}
          className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-red-400 transition-colors"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>

      <div className="pt-14 flex">
        {/* Sidebar */}
        <aside className="fixed left-0 top-14 h-[calc(100vh-3.5rem)] w-52 bg-white border-r border-gray-100 flex flex-col p-3 gap-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
                tab === id
                  ? 'bg-red-50 text-red-600'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
              {tab === id && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-red-500" />}
            </button>
          ))}
        </aside>

        {/* Main content */}
        <main className="ml-52 flex-1 p-6 min-h-[calc(100vh-3.5rem)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {tab === 'overview' && (
                <div className="space-y-6">
                  <h1 className="text-2xl font-bold text-gray-900">System Overview</h1>
                  {stats ? (
                    <>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard label="Total Faculty" value={stats.total_faculty} icon={Users} color="from-blue-500 to-indigo-600" />
                        <StatCard label="Active Faculty" value={stats.active_faculty} icon={Users} color="from-emerald-500 to-green-600" />
                        <StatCard label="Total Students" value={stats.total_students} icon={GraduationCap} color="from-violet-500 to-purple-600" />
                        <StatCard label="Active Students" value={stats.active_students} icon={GraduationCap} color="from-pink-500 to-rose-600" />
                        <StatCard label="Total Sessions" value={stats.total_sessions} icon={Camera} color="from-orange-500 to-red-500" />
                        <StatCard label="Sessions Today" value={stats.sessions_today} icon={Camera} color="from-teal-500 to-cyan-600" />
                        <StatCard label="Total Records" value={stats.total_records} icon={Database} color="from-slate-500 to-gray-600" />
                        <StatCard label="Avg Attendance" value={`${stats.avg_attendance}%`} icon={BarChart3} color="from-amber-500 to-yellow-600" />
                      </div>

                      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                        <h2 className="font-bold text-gray-900 mb-4">Quick Actions</h2>
                        <div className="grid sm:grid-cols-3 gap-3">
                          {[
                            { label: 'Manage Faculty', tab: 'faculty', color: 'bg-blue-600 hover:bg-blue-700' },
                            { label: 'Manage Students', tab: 'students', color: 'bg-violet-600 hover:bg-violet-700' },
                            { label: 'View Sessions', tab: 'sessions', color: 'bg-orange-600 hover:bg-orange-700' },
                          ].map(({ label, tab: t, color }) => (
                            <button
                              key={t}
                              onClick={() => setTab(t)}
                              className={`py-3 rounded-xl text-white font-semibold text-sm transition-all shadow-sm ${color}`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12 text-gray-400">Loading stats...</div>
                  )}
                </div>
              )}
              {tab === 'faculty' && <FacultyTab />}
              {tab === 'students' && <StudentsTab />}
              {tab === 'sessions' && <SessionsTab />}
              {tab === 'curriculum' && <CurriculumTab />}
              {tab === 'system' && <SystemTab />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

// ─── Admin Page (entry point) ─────────────────────────────────────────────────

export default function AdminPage() {
  const [adminUser, setAdminUser] = useState(null)

  // Check if already logged in via cookie
  useEffect(() => {
    adminApi.getStats()
      .then(() => setAdminUser({ username: 'admin' }))
      .catch(() => {})
  }, [])

  if (!adminUser) return <AdminLogin onLogin={setAdminUser} />
  return <AdminDashboard user={adminUser} onLogout={() => setAdminUser(null)} />
}
