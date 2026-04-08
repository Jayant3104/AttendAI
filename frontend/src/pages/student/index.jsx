import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, BookOpen, TrendingUp, User
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout'
import { Input, Card, Skeleton } from '../../components/ui'
import { RadialAttendanceChart, SubjectBarChart } from '../../components/charts'
import { studentApi } from '../../api'
import { formatDate, formatDateTime, getAttendanceColor } from '../../utils'
import { useSelector } from 'react-redux'

// ─── Student Dashboard ────────────────────────────────────────────────────────

export function StudentDashboard() {
  const user = useSelector((s) => s.auth.user)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    studentApi.getAttendanceSummary()
      .then((res) => { setSummary(res.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  return (
    <DashboardLayout userType="student">
      <div className="space-y-6">
        <h1 className="page-title">My Dashboard</h1>

        {/* Profile card */}
        <Card className="flex flex-col sm:flex-row items-center gap-6 p-6">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shadow-lg flex-shrink-0 overflow-hidden">
            {user?.profile_picture_url
              ? <img src={user.profile_picture_url} alt="" className="w-20 h-20 rounded-2xl object-cover" />
              : <span className="text-white text-3xl font-bold">{(user?.name || '?')[0]}</span>
            }
          </div>
          <div>
            <h2 className="text-xl font-heading font-bold text-gray-900">{user?.name}</h2>
            <p className="text-gray-500 text-sm">{user?.university_number}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="px-2.5 py-1 bg-primary-50 text-primary-700 text-xs font-medium rounded-lg">{user?.course}</span>
              <span className="px-2.5 py-1 bg-violet-50 text-violet-700 text-xs font-medium rounded-lg">{user?.year} Year</span>
              <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs font-medium rounded-lg">{user?.semester} Semester</span>
            </div>
          </div>
        </Card>

        {/* Stats */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading
            ? Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-28" />)
            : [
                { label: 'Total Classes', value: summary?.total_classes || 0, color: 'from-blue-500 to-indigo-600', icon: BookOpen },
                { label: 'Present', value: summary?.present_count || 0, color: 'from-emerald-500 to-green-600', icon: TrendingUp },
                { label: 'Absent', value: summary?.absent_count || 0, color: 'from-red-500 to-rose-600', icon: TrendingUp },
                { label: 'Attendance %', value: `${(summary?.attendance_percentage || 0).toFixed(1)}%`, color: 'from-violet-500 to-purple-600', icon: LayoutDashboard },
              ].map(({ label, value, color, icon: Icon }) => (
                <Card key={label} className="stat-card">
                  <div className={`stat-icon bg-gradient-to-br ${color}`}><Icon className="w-5 h-5" /></div>
                  <div>
                    <p className="text-2xl font-heading font-bold text-gray-900">{value}</p>
                    <p className="text-sm text-gray-500">{label}</p>
                  </div>
                </Card>
              ))
          }
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Radial chart */}
          <Card className="flex flex-col items-center">
            <h2 className="section-title w-full mb-4">Overall Attendance</h2>
            {loading
              ? <Skeleton className="h-48 w-48 rounded-full" />
              : <RadialAttendanceChart percentage={summary?.attendance_percentage || 0} />
            }
            {summary && (
              <p className={`text-sm font-medium mt-2 ${getAttendanceColor(summary.attendance_percentage)}`}>
                {summary.attendance_percentage >= 75
                  ? '✓ Above minimum requirement'
                  : '⚠ Below 75% — attendance at risk'}
              </p>
            )}
          </Card>

          {/* Subject breakdown */}
          <Card>
            <h2 className="section-title mb-4">By Subject</h2>
            {loading
              ? <Skeleton className="h-52" />
              : <SubjectBarChart
                  data={(summary?.subject_breakdown || []).map((s) => ({
                    subject: s.subject,
                    avg_attendance: s.percentage,
                  }))}
                />
            }
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}

// ─── My Attendance ────────────────────────────────────────────────────────────

export function MyAttendance() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [subjectFilter, setSubjectFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    studentApi.getAttendanceSummary()
      .then((res) => { setSummary(res.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const records = summary?.recent_records || []
  const filtered = records.filter((r) => {
    const matchSubject = subjectFilter
      ? r.subject.toLowerCase().includes(subjectFilter.toLowerCase())
      : true
    const matchStatus = statusFilter ? r.status === statusFilter : true
    return matchSubject && matchStatus
  })

  return (
    <DashboardLayout userType="student">
      <div className="space-y-6">
        <div>
          <h1 className="page-title">My Attendance</h1>
          <p className="text-gray-400 text-sm mt-1">
            {summary ? `${summary.total_classes} total classes · ${summary.attendance_percentage?.toFixed(1)}% attendance` : 'Loading…'}
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <Input
            placeholder="Filter by subject…"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="w-56"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-36"
          >
            <option value="">All Status</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
          </select>
          {(subjectFilter || statusFilter) && (
            <button
              onClick={() => { setSubjectFilter(''); setStatusFilter('') }}
              className="btn-ghost text-sm"
            >
              Clear
            </button>
          )}
        </div>

        <Card className="p-0 overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array(8).fill(0).map((_, i) => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-14 text-gray-400">
              <BookOpen className="w-10 h-10 mx-auto mb-2 text-gray-200" />
              <p className="font-medium">No records found</p>
              <p className="text-sm mt-1">
                {subjectFilter || statusFilter ? 'Try adjusting your filters' : 'Attendance will appear here once sessions are taken'}
              </p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {['Date', 'Subject', 'Status', 'Confidence', 'Marked At'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((record, i) => (
                  <motion.tr
                    key={i}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i * 0.02, 0.3) }}
                    className={`border-b border-gray-50 transition-colors ${
                      record.status === 'present' ? 'hover:bg-green-50/30' : 'hover:bg-red-50/30'
                    }`}
                  >
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                      {formatDate(record.date)}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 max-w-[200px] truncate">
                      {record.subject}
                    </td>
                    <td className="px-4 py-3">
                      {record.status === 'present' ? (
                        <span className="badge-present flex items-center gap-1 w-fit">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                          Present
                        </span>
                      ) : (
                        <span className="badge-absent flex items-center gap-1 w-fit">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                          Absent
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {record.confidence_score != null ? `${record.confidence_score.toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-400 whitespace-nowrap">
                      {formatDateTime(record.marked_at)}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Footer row with summary */}
          {!loading && filtered.length > 0 && (
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 flex justify-between text-xs text-gray-400">
              <span>Showing {filtered.length} of {records.length} records</span>
              <span>
                Present: {filtered.filter((r) => r.status === 'present').length} ·{' '}
                Absent: {filtered.filter((r) => r.status === 'absent').length}
              </span>
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  )
}
