import { useEffect, useState, useRef, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import Webcam from 'react-webcam'
import {
  User, Mail, Phone, GraduationCap, BookOpen, Calendar,
  Camera, Upload, CheckCircle, Edit2, Save, X, Plus, RefreshCw
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout'
import { Button, Input, Select, Card, Modal } from '../../components/ui'
import { studentApi } from '../../api'
import { formatDate, YEAR_OPTIONS, SEMESTER_OPTIONS } from '../../utils'
import { useDispatch, useSelector } from 'react-redux'
import { updateUser } from '../../store/authSlice'
import toast from 'react-hot-toast'

const ANGLE_OPTIONS = [
  { value: 'front', label: 'Front (facing camera)' },
  { value: 'left', label: 'Left profile (turn left 45°)' },
  { value: 'right', label: 'Right profile (turn right 45°)' },
]

export default function StudentProfile() {
  const user = useSelector((s) => s.auth.user)
  const dispatch = useDispatch()
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(false)
  const [photoModal, setPhotoModal] = useState(false)
  const [angleModal, setAngleModal] = useState(false)
  const [photoMode, setPhotoMode] = useState('upload')
  const [previewSrc, setPreviewSrc] = useState(null)
  const [pendingFile, setPendingFile] = useState(null)
  const [selectedAngle, setSelectedAngle] = useState('left')
  const [saving, setSaving] = useState(false)
  const webcamRef = useRef(null)

  const { register, handleSubmit, reset } = useForm()

  const loadProfile = () => {
    studentApi.getProfile().then((res) => {
      setProfile(res.data)
      reset(res.data)
    })
  }

  useEffect(() => { loadProfile() }, [])

  const captureWebcam = useCallback(() => {
    const src = webcamRef.current?.getScreenshot()
    if (!src) return
    setPreviewSrc(src)
    fetch(src).then((r) => r.blob()).then((blob) =>
      setPendingFile(new File([blob], 'webcam.jpg', { type: 'image/jpeg' }))
    )
  }, [])

  const handleFileSelect = (e) => {
    const f = e.target.files[0]
    if (!f) return
    setPendingFile(f)
    setPreviewSrc(URL.createObjectURL(f))
  }

  const resetPhotoState = () => {
    setPreviewSrc(null)
    setPendingFile(null)
    setPhotoMode('upload')
  }

  const submitPhotoUpdate = async () => {
    if (!pendingFile) return
    setSaving(true)
    try {
      const res = await studentApi.updatePhoto(pendingFile)
      dispatch(updateUser({ profile_picture_url: res.data.profile_picture_url }))
      toast.success('Face photo updated!')
      setPhotoModal(false)
      resetPhotoState()
      loadProfile()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Update failed — ensure face is visible')
    } finally {
      setSaving(false)
    }
  }

  const submitAngleEmbedding = async () => {
    if (!pendingFile) return
    setSaving(true)
    try {
      await studentApi.addFaceAngle(pendingFile, selectedAngle)
      toast.success(`${selectedAngle} angle embedding added!`)
      setAngleModal(false)
      resetPhotoState()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed — ensure face is visible')
    } finally {
      setSaving(false)
    }
  }

  const onSubmit = async (data) => {
    setSaving(true)
    try {
      await studentApi.updateProfile({
        full_name: data.full_name,
        phone_number: data.phone_number,
        course: data.course,
        year: data.year,
        semester: data.semester,
      })
      dispatch(updateUser({ name: data.full_name }))
      toast.success('Profile updated!')
      setEditing(false)
      loadProfile()
    } catch {
      toast.error('Update failed')
    } finally {
      setSaving(false)
    }
  }

  // Shared webcam/upload capture UI
  const PhotoCapture = ({ onSubmitClick, submitLabel }) => (
    <div className="space-y-4">
      <div className="flex gap-2">
        {['upload', 'webcam'].map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => { setPhotoMode(mode); resetPhotoState() }}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border text-sm font-medium transition-all ${
              photoMode === mode
                ? 'border-primary-500 bg-primary-50 text-primary-700'
                : 'border-gray-200 text-gray-500 hover:border-gray-300'
            }`}
          >
            {mode === 'upload' ? <Upload className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            {mode.charAt(0).toUpperCase() + mode.slice(1)}
          </button>
        ))}
      </div>

      {previewSrc ? (
        <div className="relative">
          <img src={previewSrc} alt="Preview" className="w-full h-48 object-cover rounded-xl border border-primary-200" />
          <button
            type="button"
            onClick={resetPhotoState}
            className="absolute top-2 right-2 w-7 h-7 bg-white rounded-full shadow flex items-center justify-center hover:bg-red-50 text-gray-500 hover:text-red-500"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-white/90 rounded-lg px-2 py-1">
            <CheckCircle className="w-3.5 h-3.5 text-green-500" />
            <span className="text-xs font-medium">Photo ready</span>
          </div>
        </div>
      ) : photoMode === 'webcam' ? (
        <div className="space-y-2">
          <div className="rounded-xl overflow-hidden border border-primary-200">
            <Webcam
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              className="w-full"
              videoConstraints={{ facingMode: 'user' }}
            />
          </div>
          <Button type="button" onClick={captureWebcam} variant="secondary" className="w-full justify-center">
            <Camera className="w-4 h-4" /> Capture
          </Button>
        </div>
      ) : (
        <label className="flex flex-col items-center justify-center gap-2 h-40 border-2 border-dashed border-primary-200 rounded-xl bg-primary-50/50 cursor-pointer hover:border-primary-400 transition-colors">
          <Upload className="w-7 h-7 text-primary-400" />
          <span className="text-sm text-gray-500">Click to select photo</span>
          <span className="text-xs text-gray-400">Face must be clearly visible</span>
          <input type="file" className="hidden" accept="image/*" onChange={handleFileSelect} />
        </label>
      )}

      {pendingFile && (
        <Button
          type="button"
          loading={saving}
          onClick={onSubmitClick}
          className="w-full justify-center"
        >
          <CheckCircle className="w-4 h-4" /> {submitLabel}
        </Button>
      )}
    </div>
  )

  return (
    <DashboardLayout userType="student">
      <div className="max-w-lg mx-auto space-y-6">
        <h1 className="page-title">My Profile</h1>

        {/* Photo + name card */}
        <Card className="flex items-center gap-5">
          <div className="relative flex-shrink-0">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shadow-lg overflow-hidden">
              {profile?.profile_picture_url ? (
                <img src={profile.profile_picture_url} alt="" className="w-20 h-20 object-cover" />
              ) : (
                <span className="text-white text-3xl font-bold">
                  {(profile?.full_name || '?')[0]?.toUpperCase()}
                </span>
              )}
            </div>
            <button
              onClick={() => setPhotoModal(true)}
              className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary-600 rounded-full flex items-center justify-center shadow text-white hover:bg-primary-700 transition-colors"
              title="Update face photo"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>
          <div>
            <h2 className="text-xl font-heading font-bold text-gray-900">
              {profile?.full_name}
            </h2>
            <p className="text-gray-400 text-sm">{profile?.university_number}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="px-2 py-0.5 bg-primary-50 text-primary-700 text-xs rounded-lg">{profile?.course}</span>
              <span className="px-2 py-0.5 bg-violet-50 text-violet-700 text-xs rounded-lg">{profile?.year} Year</span>
              <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs rounded-lg">{profile?.semester} Sem.</span>
            </div>
          </div>
        </Card>

        {/* Details card */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Account Details</h2>
            <button
              onClick={() => setEditing((e) => !e)}
              className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              {editing ? <><X className="w-4 h-4" /> Cancel</> : <><Edit2 className="w-4 h-4" /> Edit</>}
            </button>
          </div>

          {editing ? (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input label="Full Name" {...register('full_name')} />
              <Input label="Course" {...register('course')} />
              <div className="grid grid-cols-2 gap-3">
                <Select label="Year" options={YEAR_OPTIONS} {...register('year')} />
                <Select label="Semester" options={SEMESTER_OPTIONS} {...register('semester')} />
              </div>
              <Input label="Phone Number" {...register('phone_number')} />
              <Button type="submit" loading={saving} className="w-full justify-center">
                <Save className="w-4 h-4" /> Save Changes
              </Button>
            </form>
          ) : (
            <div className="space-y-1">
              {profile && [
                { icon: User, label: 'Full Name', value: profile.full_name },
                { icon: GraduationCap, label: 'University Number', value: profile.university_number },
                { icon: BookOpen, label: 'Course', value: profile.course },
                { icon: Calendar, label: 'Year / Semester', value: `${profile.year} Year · ${profile.semester} Semester` },
                { icon: Mail, label: 'Email', value: profile.email },
                { icon: Phone, label: 'Phone', value: profile.phone_number || '—' },
                { icon: CheckCircle, label: 'Face Registered', value: profile.has_face_embedding ? '✓ Yes' : '✗ Not registered' },
                { icon: Calendar, label: 'Joined', value: formatDate(profile.created_at) },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-0">
                  <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-primary-500" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">{label}</p>
                    <p className="text-sm text-gray-800 font-medium mt-0.5">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Multi-angle embeddings */}
        <Card>
          <h2 className="section-title mb-2">Face Recognition Angles</h2>
          <p className="text-xs text-gray-400 mb-4">
            Add more face angles to improve recognition accuracy in group photos
          </p>
          <Button
            variant="secondary"
            onClick={() => setAngleModal(true)}
            className="w-full justify-center"
          >
            <Plus className="w-4 h-4" /> Add Face Angle
          </Button>
        </Card>
      </div>

      {/* Update photo modal */}
      <Modal isOpen={photoModal} onClose={() => { setPhotoModal(false); resetPhotoState() }} title="Update Face Photo">
        <p className="text-sm text-gray-500 mb-4">
          This will replace your current face photo and re-extract the embedding for recognition.
        </p>
        <PhotoCapture onSubmitClick={submitPhotoUpdate} submitLabel="Update Face Photo" />
      </Modal>

      {/* Add angle modal */}
      <Modal isOpen={angleModal} onClose={() => { setAngleModal(false); resetPhotoState() }} title="Add Face Angle">
        <div className="space-y-4">
          <Select
            label="Face Angle"
            options={ANGLE_OPTIONS}
            value={selectedAngle}
            onChange={(e) => setSelectedAngle(e.target.value)}
          />
          <PhotoCapture onSubmitClick={submitAngleEmbedding} submitLabel={`Save ${selectedAngle} Angle`} />
        </div>
      </Modal>
    </DashboardLayout>
  )
}
