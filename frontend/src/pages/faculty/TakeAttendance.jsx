import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, AnimatePresence } from 'framer-motion'
import { Camera, Bell, Loader2, CheckCircle, Wifi, WifiOff } from 'lucide-react'
import { DashboardLayout } from '../../components/layout'
import { Button, Input, Card } from '../../components/ui'
import { GroupPhotoUpload, AttendanceResults } from '../../components/attendance'
import { attendanceApi } from '../../api'
import { useWebSocket } from '../../hooks'
import { YEAR_OPTIONS } from '../../utils'
import { getLiveBranches, getLiveSubjects, getSemestersByYear } from '../../utils/curriculum'
import toast from 'react-hot-toast'

const schema = z.object({
  course: z.string().min(1, 'Branch required'),
  year: z.string().min(1, 'Year required'),
  semester: z.string().min(1, 'Semester required'),
  subject: z.string().min(1, 'Subject required'),
  date: z.string().optional(),
})

function DropdownField({ label, value, onChange, options, placeholder, disabled, error, required }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
        {disabled && <span className="text-gray-400 font-normal ml-1 text-xs">(fill previous fields first)</span>}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`input-field ${error ? 'border-red-400' : ''} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}

export default function TakeAttendance() {
  const [file, setFile] = useState(null)
  const [sessionId, setSessionId] = useState(null)
  const [session, setSession] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [notifying, setNotifying] = useState(false)
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))

  // Cascading dropdown state
  const [branch, setBranch] = useState('')
  const [year, setYear] = useState('')
  const [semester, setSemester] = useState('')
  const [subject, setSubject] = useState('')
  const [semesterOpts, setSemesterOpts] = useState([])
  const [subjectOpts, setSubjectOpts] = useState([])
  const [errors, setErrors] = useState({})

  // Year → Semester cascade
  useEffect(() => {
    if (year) {
      setSemesterOpts(getSemestersByYear(year))
      setSemester('')
      setSubject('')
      setSubjectOpts([])
    }
  }, [year])

  // Branch + Semester → Subject cascade
  useEffect(() => {
    if (branch && semester) {
      setSubjectOpts(getLiveSubjects(branch, semester))
      setSubject('')
    }
  }, [branch, semester])

  const { connected } = useWebSocket(sessionId, (data) => {
    if (data.type === 'session_update') {
      setSession((prev) => prev ? { ...prev, ...data, processing_status: data.status } : null)
      if (data.status === 'done') {
        toast.success(`Done! ${data.present_count} present, ${data.absent_count} absent.`)
        attendanceApi.getSession(sessionId).then((res) => setSession(res.data))
      }
    }
  })

  const validate = () => {
    const e = {}
    if (!branch) e.course = 'Branch required'
    if (!year) e.year = 'Year required'
    if (!semester) e.semester = 'Semester required'
    if (!subject) e.subject = 'Subject required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    if (!file) { toast.error('Please upload a group photo'); return }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('course', branch)
      formData.append('year', year)
      formData.append('semester', semester)
      formData.append('subject', subject)
      if (date) formData.append('date', date)
      formData.append('group_image', file)

      const res = await attendanceApi.takeAttendance(formData)
      setSessionId(res.data.session_id)
      setSession({
        id: res.data.session_id,
        group_image_url: res.data.group_image_url,
        processing_status: 'pending',
        present_count: 0, absent_count: 0, total_students: 0,
        records: [], is_locked: false,
        course: branch, year, semester, subject,
      })
      toast.success('Processing started!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit')
    } finally {
      setSubmitting(false)
    }
  }

  const handleOverride = async (studentId, newStatus) => {
    try {
      await attendanceApi.overrideRecord(sessionId, studentId, newStatus)
      toast.success(`Marked as ${newStatus}`)
      const res = await attendanceApi.getSession(sessionId)
      setSession(res.data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Override failed')
    }
  }

  const notifyAbsent = async () => {
    setNotifying(true)
    try {
      await attendanceApi.notifyAbsent(sessionId)
      toast.success('Notifications queued for absent students')
    } catch { toast.error('Failed to send notifications') }
    finally { setNotifying(false) }
  }

  const resetAll = () => {
    setFile(null); setSession(null); setSessionId(null)
    setBranch(''); setYear(''); setSemester(''); setSubject('')
    setSemesterOpts([]); setSubjectOpts([]); setErrors({})
  }

  return (
    <DashboardLayout userType="faculty">
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Take Attendance</h1>
            <p className="text-gray-400 text-sm mt-1">Upload a group photo to auto-mark attendance</p>
          </div>
          {sessionId && (
            <span className={`flex items-center gap-1.5 text-sm ${connected ? 'text-green-600' : 'text-gray-400'}`}>
              {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {connected ? 'Live' : 'Connecting...'}
            </span>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* ── Form ── */}
          <div className="space-y-5">
            <Card>
              <h2 className="section-title mb-4">Session Details</h2>
              <form onSubmit={onSubmit} className="space-y-4">

                {/* Branch */}
                <DropdownField
                  label="Branch"
                  value={branch}
                  onChange={(v) => { setBranch(v); setErrors((e) => ({ ...e, course: '' })) }}
                  options={getLiveBranches()}
                  placeholder="Select Branch"
                  required
                  error={errors.course}
                />

                {/* Year */}
                <DropdownField
                  label="Year"
                  value={year}
                  onChange={(v) => { setYear(v); setErrors((e) => ({ ...e, year: '' })) }}
                  options={YEAR_OPTIONS}
                  placeholder="Select Year"
                  required
                  error={errors.year}
                />

                {/* Semester — only show semesters for selected year */}
                <DropdownField
                  label="Semester"
                  value={semester}
                  onChange={(v) => { setSemester(v); setErrors((e) => ({ ...e, semester: '' })) }}
                  options={semesterOpts}
                  placeholder={year ? 'Select Semester' : 'Select year first'}
                  disabled={!year}
                  required
                  error={errors.semester}
                />

                {/* Subject — only show subjects for selected branch + semester */}
                <DropdownField
                  label="Subject"
                  value={subject}
                  onChange={(v) => { setSubject(v); setErrors((e) => ({ ...e, subject: '' })) }}
                  options={subjectOpts}
                  placeholder={
                    !branch ? 'Select branch first' :
                    !semester ? 'Select semester first' :
                    subjectOpts.length === 0 ? 'No subjects found' :
                    'Select Subject'
                  }
                  disabled={!branch || !semester}
                  required
                  error={errors.subject}
                />

                {/* Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="input-field"
                  />
                </div>

                {/* Photo */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Group Photo <span className="text-red-500">*</span>
                  </label>
                  <GroupPhotoUpload file={file} onFileSelect={setFile} onClear={() => setFile(null)} />
                </div>

                <div className="flex gap-3">
                  <Button type="submit" loading={submitting} className="flex-1 justify-center" disabled={!!sessionId}>
                    <Camera className="w-4 h-4" />
                    {sessionId ? 'Processing...' : 'Process Attendance'}
                  </Button>
                  {sessionId && (
                    <Button type="button" variant="secondary" onClick={resetAll}>New Session</Button>
                  )}
                </div>
              </form>
            </Card>

            {/* Status */}
            <AnimatePresence>
              {session && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <Card>
                    <h3 className="section-title mb-3">Processing Status</h3>
                    <div className="space-y-3">
                      <div className={`flex items-center gap-3 p-3 rounded-xl border ${
                        session.processing_status === 'done' ? 'bg-green-50 border-green-200' :
                        session.processing_status === 'failed' ? 'bg-red-50 border-red-200' :
                        'bg-blue-50 border-blue-200'
                      }`}>
                        {session.processing_status === 'done' ? (
                          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                        ) : session.processing_status === 'failed' ? (
                          <span className="text-red-500 text-lg">✗</span>
                        ) : (
                          <Loader2 className="w-5 h-5 text-blue-600 animate-spin flex-shrink-0" />
                        )}
                        <div>
                          <p className="text-sm font-semibold capitalize">{session.processing_status}</p>
                          <p className="text-xs text-gray-500">
                            {session.processing_status === 'done'
                              ? `${session.present_count} present · ${session.absent_count} absent`
                              : session.processing_status === 'processing'
                              ? 'Detecting faces and matching...'
                              : 'Queued for processing'}
                          </p>
                        </div>
                      </div>
                      {session.processing_status === 'done' && session.absent_count > 0 && (
                        <Button variant="secondary" loading={notifying} onClick={notifyAbsent} className="w-full justify-center">
                          <Bell className="w-4 h-4" /> Notify {session.absent_count} Absent Students
                        </Button>
                      )}
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Results ── */}
          <div>
            <Card className="h-full">
              <h2 className="section-title mb-4">{session ? 'Attendance Results' : 'Results will appear here'}</h2>
              {session ? (
                <AttendanceResults session={session} onOverride={session.processing_status === 'done' ? handleOverride : null} />
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mb-4">
                    <Camera className="w-8 h-8 text-primary-300" />
                  </div>
                  <p className="text-gray-400 text-sm">Fill out the form and upload a group photo to start</p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
