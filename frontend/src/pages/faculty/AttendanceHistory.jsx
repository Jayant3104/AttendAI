import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  History, Filter, RefreshCw, ChevronLeft, Bell,
  Lock, CheckCircle, XCircle, Eye, Calendar
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout'
import { Button, Input, Select, Card, Skeleton, EmptyState, Badge } from '../../components/ui'
import { AttendanceResults, SessionCard } from '../../components/attendance'
import { attendanceApi } from '../../api'
import { YEAR_OPTIONS, SEMESTER_OPTIONS, formatDate, formatDateTime } from '../../utils'
import toast from 'react-hot-toast'

// ─── Attendance History ───────────────────────────────────────────────────────

export function AttendanceHistory() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    course: '', year: '', semester: '', subject: '', date_from: '', date_to: '',
  })

  const load = async (p = 1) => {
    setLoading(true)
    try {
      const params = { page: p, per_page: 20 }
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v })
      const { data } = await attendanceApi.getSessions(params)
      setSessions(data.items)
      setTotal(data.total)
      setTotalPages(data.total_pages)
    } catch {
      toast.error('Failed to load sessions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(1); setPage(1) }, [JSON.stringify(filters)])
  useEffect(() => { load(page) }, [page])

  const statusColors = {
    done: 'badge-present',
    processing: 'badge-processing',
    pending: 'badge-pending',
    failed: 'badge-absent',
  }

  return (
    <DashboardLayout userType="faculty">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Attendance History</h1>
            <p className="text-gray-400 text-sm mt-1">{total} sessions found</p>
          </div>
          <Link to="/faculty/export" className="btn-secondary text-sm">
            Export Reports
          </Link>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-wrap gap-3">
            <Input placeholder="Course" value={filters.course} onChange={(e) => setFilters(f => ({ ...f, course: e.target.value }))} className="w-44" />
            <Select options={YEAR_OPTIONS} placeholder="All Years" value={filters.year} onChange={(e) => setFilters(f => ({ ...f, year: e.target.value }))} className="w-36" />
            <Select options={SEMESTER_OPTIONS} placeholder="All Sems." value={filters.semester} onChange={(e) => setFilters(f => ({ ...f, semester: e.target.value }))} className="w-40" />
            <Input placeholder="Subject" value={filters.subject} onChange={(e) => setFilters(f => ({ ...f, subject: e.target.value }))} className="w-44" />
            <Input type="date" label="" value={filters.date_from} onChange={(e) => setFilters(f => ({ ...f, date_from: e.target.value }))} className="w-40" />
            <Input type="date" label="" value={filters.date_to} onChange={(e) => setFilters(f => ({ ...f, date_to: e.target.value }))} className="w-40" />
            <Button variant="ghost" onClick={() => setFilters({ course:'',year:'',semester:'',subject:'',date_from:'',date_to:'' })}>
              <RefreshCw className="w-4 h-4" /> Reset
            </Button>
          </div>
        </Card>

        {/* Sessions table */}
        <Card className="p-0 overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">{Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : sessions.length === 0 ? (
            <EmptyState icon={History} title="No sessions found" description="Adjust your filters or take a new attendance session" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    {['Date', 'Subject', 'Course', 'Year', 'Sem.', 'Present', 'Absent', 'Rate', 'Status', ''].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => {
                    const pct = s.total_students > 0 ? Math.round(s.present_count / s.total_students * 100) : 0
                    return (
                      <tr key={s.id} className="border-b border-gray-50 hover:bg-primary-50/30 transition-colors">
                        <td className="px-4 py-3 text-sm text-gray-600 flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-gray-300" />
                          {formatDate(s.date)}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-900 max-w-40 truncate">{s.subject}</td>
                        <td className="px-4 py-3 text-sm text-gray-600 max-w-36 truncate">{s.course}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{s.year}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{s.semester}</td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-1 text-sm text-green-600">
                            <CheckCircle className="w-3.5 h-3.5" />{s.present_count}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-1 text-sm text-red-500">
                            <XCircle className="w-3.5 h-3.5" />{s.absent_count}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-sm font-bold ${pct >= 75 ? 'text-green-600' : 'text-red-500'}`}>{pct}%</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span className={statusColors[s.processing_status] || 'badge-pending'}>{s.processing_status}</span>
                            {s.is_locked && <Lock className="w-3 h-3 text-gray-400" />}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => navigate(`/faculty/attendance/session/${s.id}`)}
                            className="flex items-center gap-1 text-xs text-primary-600 hover:underline font-medium"
                          >
                            <Eye className="w-3.5 h-3.5" /> View
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
              <p className="text-sm text-gray-400">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  )
}

// ─── Session Detail ───────────────────────────────────────────────────────────

export function SessionDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notifying, setNotifying] = useState(false)

  useEffect(() => {
    attendanceApi.getSession(id).then((res) => {
      setSession(res.data)
      setLoading(false)
    }).catch(() => {
      toast.error('Session not found')
      navigate('/faculty/attendance/history')
    })
  }, [id])

  const handleOverride = async (studentId, newStatus) => {
    try {
      await attendanceApi.overrideRecord(id, studentId, newStatus)
      toast.success(`Marked as ${newStatus}`)
      const res = await attendanceApi.getSession(id)
      setSession(res.data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Override failed')
    }
  }

  const notifyAbsent = async () => {
    setNotifying(true)
    try {
      await attendanceApi.notifyAbsent(id)
      toast.success('Notifications sent to absent students')
    } catch {
      toast.error('Failed to send notifications')
    } finally {
      setNotifying(false)
    }
  }

  return (
    <DashboardLayout userType="faculty">
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="page-title">Session Detail</h1>
            {session && (
              <p className="text-gray-400 text-sm mt-1">
                {session.subject} · {session.course} · {formatDate(session.date)}
              </p>
            )}
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-96" />
          </div>
        ) : session ? (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Meta + image */}
            <div className="space-y-4">
              <Card>
                <h2 className="section-title mb-3">Session Info</h2>
                <div className="space-y-2.5 text-sm">
                  {[
                    { label: 'Subject', value: session.subject },
                    { label: 'Course', value: session.course },
                    { label: 'Year / Semester', value: `${session.year} · ${session.semester}` },
                    { label: 'Date', value: formatDate(session.date) },
                    { label: 'Status', value: <span className={`badge-${session.processing_status === 'done' ? 'present' : 'pending'}`}>{session.processing_status}</span> },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between">
                      <span className="text-gray-400">{label}</span>
                      <span className="font-medium text-gray-800">{value}</span>
                    </div>
                  ))}
                </div>
              </Card>

              {session.group_image_url && (
                <Card className="p-3">
                  <p className="text-xs text-gray-400 mb-2 font-medium">Group Photo</p>
                  <img
                    src={session.group_image_url}
                    alt="Group"
                    className="w-full rounded-xl object-cover max-h-48"
                  />
                </Card>
              )}

              {session.absent_count > 0 && session.processing_status === 'done' && (
                <Button
                  variant="secondary"
                  loading={notifying}
                  onClick={notifyAbsent}
                  className="w-full justify-center"
                >
                  <Bell className="w-4 h-4" />
                  Notify {session.absent_count} Absent
                </Button>
              )}
            </div>

            {/* Records */}
            <div className="lg:col-span-2">
              <Card>
                <h2 className="section-title mb-4">Attendance Records</h2>
                <AttendanceResults session={session} onOverride={handleOverride} />
              </Card>
            </div>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  )
}
