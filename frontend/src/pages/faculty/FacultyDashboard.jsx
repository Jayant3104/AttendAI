import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Users, Camera, TrendingUp, AlertTriangle, Clock,
  ChevronRight, BarChart3, Calendar, CheckCircle, XCircle
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout'
import { Card, Skeleton, ProgressBar } from '../../components/ui'
import { WeeklyTrendChart, SubjectBarChart } from '../../components/charts'
import { SessionCard } from '../../components/attendance'
import { facultyApi, attendanceApi } from '../../api'
import { formatDate, getAttendanceColor } from '../../utils'
import { useSelector } from 'react-redux'

const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.07 } } },
  item: { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } },
}

export default function FacultyDashboard() {
  const navigate = useNavigate()
  const user = useSelector((s) => s.auth.user)
  const [stats, setStats] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, analyticsRes] = await Promise.all([
          facultyApi.getDashboardStats(),
          attendanceApi.getAnalytics(),
        ])
        setStats(statsRes.data)
        setAnalytics(analyticsRes.data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const statCards = stats ? [
    {
      label: 'Total Students',
      value: stats.total_students,
      icon: Users,
      color: 'from-blue-500 to-indigo-600',
      link: '/faculty/students',
    },
    {
      label: "Today's Sessions",
      value: stats.today_sessions,
      icon: Camera,
      color: 'from-violet-500 to-purple-600',
      link: '/faculty/attendance/take',
    },
    {
      label: 'Avg Attendance',
      value: `${stats.avg_attendance_pct}%`,
      icon: TrendingUp,
      color: 'from-emerald-500 to-green-600',
      link: '/faculty/attendance/history',
    },
    {
      label: 'Low Attendance',
      value: stats.low_attendance_students,
      icon: AlertTriangle,
      color: 'from-orange-500 to-red-500',
      subtitle: 'Below 75%',
    },
  ] : []

  return (
    <DashboardLayout userType="faculty">
      <div className="space-y-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="page-title">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
            <span className="text-gradient">{user?.faculty_name || user?.name}</span> 👋
          </h1>
          <p className="text-gray-400 text-sm mt-1">{formatDate(new Date(), 'EEEE, MMMM do yyyy')}</p>
        </motion.div>

        {/* Stat cards */}
        <motion.div
          variants={stagger.container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {loading
            ? Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-28" />)
            : statCards.map(({ label, value, icon: Icon, color, link, subtitle }) => (
                <motion.div key={label} variants={stagger.item}>
                  <div
                    className={`card stat-card ${link ? 'hover:shadow-card-hover cursor-pointer' : ''} transition-all`}
                    onClick={() => link && navigate(link)}
                  >
                    <div className={`stat-icon bg-gradient-to-br ${color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-heading font-bold text-gray-900">{value}</p>
                      <p className="text-sm text-gray-500">{label}</p>
                      {subtitle && <p className="text-xs text-orange-500">{subtitle}</p>}
                    </div>
                  </div>
                </motion.div>
              ))}
        </motion.div>

        {/* Charts row */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title">Weekly Trend</h2>
              <BarChart3 className="w-4 h-4 text-gray-300" />
            </div>
            {loading ? (
              <Skeleton className="h-52" />
            ) : (
              <WeeklyTrendChart data={analytics?.weekly_trends || []} />
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title">Subject-wise Attendance</h2>
              <BarChart3 className="w-4 h-4 text-gray-300" />
            </div>
            {loading ? (
              <Skeleton className="h-52" />
            ) : (
              <SubjectBarChart data={analytics?.subject_wise_stats || []} />
            )}
          </Card>
        </div>

        {/* Low attendance + Recent sessions */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Low attendance alerts */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
                Low Attendance Alerts
              </h2>
              <span className="text-xs text-orange-500 font-medium">Below 75%</span>
            </div>
            {loading ? (
              <div className="space-y-3">
                {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-12" />)}
              </div>
            ) : stats?.low_attendance_list?.length > 0 ? (
              <div className="space-y-3">
                {stats.low_attendance_list.map((student) => (
                  <div key={student.id} className="flex items-center gap-3 p-3 bg-orange-50 border border-orange-100 rounded-xl">
                    <div className="w-9 h-9 rounded-full bg-orange-200 flex items-center justify-center flex-shrink-0">
                      {student.profile_picture_url ? (
                        <img src={student.profile_picture_url} className="w-9 h-9 rounded-full object-cover" alt="" />
                      ) : (
                        <span className="text-orange-700 text-sm font-bold">{student.full_name[0]}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{student.full_name}</p>
                      <p className="text-xs text-gray-500">{student.course} · {student.year}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={`text-sm font-bold ${getAttendanceColor(student.attendance_percentage)}`}>
                        {student.attendance_percentage}%
                      </p>
                      <ProgressBar value={student.attendance_percentage} className="w-20 mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-400 text-sm py-8">
                🎉 All students above 75% attendance
              </p>
            )}
          </Card>

          {/* Recent sessions */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-400" />
                Recent Sessions
              </h2>
              <Link to="/faculty/attendance/history" className="text-xs text-primary-600 hover:underline font-medium flex items-center gap-1">
                View all <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
            {loading ? (
              <div className="space-y-3">
                {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-24" />)}
              </div>
            ) : stats?.recent_sessions?.length > 0 ? (
              <div className="space-y-3">
                {stats.recent_sessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    onClick={() => navigate(`/faculty/attendance/session/${session.id}`)}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Camera className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">No sessions yet</p>
                <Link to="/faculty/attendance/take" className="btn-primary text-sm mt-3 inline-flex">
                  Take First Attendance
                </Link>
              </div>
            )}
          </Card>
        </div>

        {/* Quick actions */}
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { to: '/faculty/attendance/take', icon: Camera, label: 'Take Attendance', desc: 'Upload group photo', color: 'from-indigo-500 to-primary-600' },
            { to: '/faculty/students', icon: Users, label: 'Manage Students', desc: 'View and manage student list', color: 'from-violet-500 to-purple-600' },
            { to: '/faculty/export', icon: BarChart3, label: 'Export Reports', desc: 'Download Excel or PDF', color: 'from-emerald-500 to-green-600' },
          ].map(({ to, icon: Icon, label, desc, color }) => (
            <Link key={to} to={to}>
              <motion.div
                whileHover={{ y: -3 }}
                className={`bg-gradient-to-br ${color} rounded-2xl p-5 text-white shadow-md hover:shadow-lg transition-all`}
              >
                <Icon className="w-7 h-7 mb-3 opacity-80" />
                <p className="font-heading font-bold">{label}</p>
                <p className="text-sm opacity-70 mt-1">{desc}</p>
              </motion.div>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}