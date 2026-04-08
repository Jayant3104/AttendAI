import { useState, useRef, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import Webcam from 'react-webcam'
import {
  Eye, EyeOff, Brain, Mail, Lock, User, Phone, Building,
  CreditCard, Camera, Upload, X, CheckCircle, AlertCircle,
  GraduationCap, BookOpen
} from 'lucide-react'
import { Button, Input, Select } from '../../components/ui'
import { Navbar } from '../../components/layout'
import { authApi, facultyApi, studentApi } from '../../api'
import { useAuth } from '../../hooks'
import { YEAR_OPTIONS } from '../../utils'
import { getLiveBranches, getSemestersByYear } from '../../utils/curriculum'
import toast from 'react-hot-toast'

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
}

function AuthCard({ children, title, subtitle }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 flex items-center justify-center p-4 pt-20">
      <Navbar />
      <motion.div variants={cardVariants} initial="hidden" animate="show" className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-2xl flex items-center justify-center shadow-md">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="font-heading font-black text-2xl text-gradient">AttendAI</span>
          </div>
          <h1 className="text-2xl font-heading font-bold text-gray-900">{title}</h1>
          <p className="text-gray-500 text-sm mt-1">{subtitle}</p>
        </div>
        <div className="card shadow-xl border-0">
          {children}
        </div>
      </motion.div>
    </div>
  )
}

// ─── Faculty Login ────────────────────────────────────────────────────────────

const facultyLoginSchema = z.object({
  identifier: z.string().min(1, 'Email or Faculty ID required'),
  password: z.string().min(1, 'Password required'),
})

export function FacultyLogin() {
  const { loginFaculty } = useAuth()
  const navigate = useNavigate()
  const [showPw, setShowPw] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(facultyLoginSchema),
  })

  const onSubmit = async (data) => {
    try {
      await loginFaculty(data)
      toast.success('Welcome back!')
      navigate('/faculty/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Login failed')
    }
  }

  return (
    <AuthCard title="Faculty Login" subtitle="Sign in to manage attendance">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Email or Faculty ID"
          placeholder="e.g. FAC-2024-12345"
          icon={<CreditCard className="w-4 h-4" />}
          error={errors.identifier?.message}
          {...register('identifier')}
        />
        <div className="relative">
          <Input
            label="Password"
            type={showPw ? 'text' : 'password'}
            placeholder="••••••••"
            icon={<Lock className="w-4 h-4" />}
            error={errors.password?.message}
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPw(!showPw)}
            className="absolute right-3 top-9 text-gray-400 hover:text-gray-600"
          >
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <Button type="submit" loading={isSubmitting} className="w-full justify-center">
          Sign In
        </Button>
        <p className="text-center text-sm text-gray-500">
          No account?{' '}
          <Link to="/faculty/register" className="text-primary-600 font-semibold hover:underline">
            Register here
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}

// ─── Faculty Register ─────────────────────────────────────────────────────────

const facultyRegisterSchema = z.object({
  faculty_name: z.string().min(2, 'Name must be at least 2 characters'),
  department: z.string().min(2, 'Department required'),
  email: z.string().email('Invalid email'),
  phone_number: z.string().optional(),
  password: z
    .string()
    .min(8, 'Minimum 8 characters')
    .regex(/[A-Z]/, 'Must contain uppercase letter')
    .regex(/[0-9]/, 'Must contain a number'),
})

export function FacultyRegister() {
  const navigate = useNavigate()
  const [done, setDone] = useState(false)
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(facultyRegisterSchema),
  })
  const pw = watch('password', '')
  const strength = [pw.length >= 8, /[A-Z]/.test(pw), /[0-9]/.test(pw), /[^a-zA-Z0-9]/.test(pw)]
  const strengthScore = strength.filter(Boolean).length

  const onSubmit = async (data) => {
    try {
      const res = await facultyApi.register(data)
      setDone(true)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed')
    }
  }

  if (done) {
    return (
      <AuthCard title="Check Your Email" subtitle="Verification link sent">
        <div className="text-center py-6 space-y-4">
          <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <p className="text-gray-600">We sent a verification link to your email. Please verify before logging in.</p>
          <Link to="/faculty/login" className="btn-primary inline-flex justify-center w-full">
            Go to Login
          </Link>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Faculty Registration" subtitle="Create your faculty account">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input label="Full Name" placeholder="Dr. Jane Smith" icon={<User className="w-4 h-4" />} error={errors.faculty_name?.message} {...register('faculty_name')} />
        <Input label="Department" placeholder="Computer Science" icon={<Building className="w-4 h-4" />} error={errors.department?.message} {...register('department')} />
        <Input label="Email" type="email" placeholder="faculty@university.edu" icon={<Mail className="w-4 h-4" />} error={errors.email?.message} {...register('email')} />
        <Input label="Phone (optional)" placeholder="+1 234 567 8900" icon={<Phone className="w-4 h-4" />} {...register('phone_number')} />
        <div>
          <Input label="Password" type="password" placeholder="Create a strong password" icon={<Lock className="w-4 h-4" />} error={errors.password?.message} {...register('password')} />
          {pw && (
            <div className="mt-2 space-y-1">
              <div className="flex gap-1">
                {[0,1,2,3].map(i => (
                  <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < strengthScore ? ['bg-red-400','bg-yellow-400','bg-blue-400','bg-green-500'][strengthScore-1] : 'bg-gray-200'}`} />
                ))}
              </div>
              <p className="text-xs text-gray-400">
                {['','Weak','Fair','Good','Strong'][strengthScore]} password
              </p>
            </div>
          )}
        </div>
        <Button type="submit" loading={isSubmitting} className="w-full justify-center">
          Create Account
        </Button>
        <p className="text-center text-sm text-gray-500">
          Already registered?{' '}
          <Link to="/faculty/login" className="text-primary-600 font-semibold hover:underline">Login</Link>
        </p>
      </form>
    </AuthCard>
  )
}

// ─── Student Login ─────────────────────────────────────────────────────────────

const studentLoginSchema = z.object({
  email: z.string().email('Invalid email'),
  university_number: z.string().min(3, 'University number required'),
})

export function StudentLogin() {
  const { loginStudent } = useAuth()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(studentLoginSchema),
  })

  const onSubmit = async (data) => {
    try {
      await loginStudent(data)
      toast.success('Welcome back!')
      navigate('/student/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Login failed')
    }
  }

  return (
    <AuthCard title="Student Login" subtitle="Sign in with your email and university number">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input label="Email" type="email" placeholder="student@university.edu" icon={<Mail className="w-4 h-4" />} error={errors.email?.message} {...register('email')} />
        <Input label="University Number" placeholder="e.g. CS-2021-001" icon={<GraduationCap className="w-4 h-4" />} error={errors.university_number?.message} {...register('university_number')} />
        <Button type="submit" loading={isSubmitting} className="w-full justify-center">
          Sign In
        </Button>
        <p className="text-center text-sm text-gray-500">
          No account?{' '}
          <Link to="/student/register" className="text-primary-600 font-semibold hover:underline">Register here</Link>
        </p>
      </form>
    </AuthCard>
  )
}

// ─── Student Register ─────────────────────────────────────────────────────────

const studentRegisterSchema = z.object({
  full_name: z.string().min(2, 'Name required'),
  university_number: z.string().min(3, 'University number required'),
  course: z.string().min(2, 'Course required'),
  year: z.string().min(1, 'Year required'),
  semester: z.string().min(1, 'Semester required'),
  email: z.string().email('Invalid email'),
  phone_number: z.string().optional(),
})

export function StudentRegister() {
  const navigate = useNavigate()
  const [done, setDone] = useState(false)
  const [photoMode, setPhotoMode] = useState('upload')
  const [photo, setPhoto] = useState(null)
  const [photoFile, setPhotoFile] = useState(null)
  const webcamRef = useRef(null)

  // Cascading dropdowns
  const [selBranch, setSelBranch] = useState('')
  const [selYear, setSelYear] = useState('')
  const [selSemester, setSelSemester] = useState('')
  const [semesterOpts, setSemesterOpts] = useState([])

  // When year changes, update semester options
  const handleYearChange = (y, setVal) => {
    setSelYear(y)
    setSelSemester('')
    setSemesterOpts(getSemestersByYear(y))
    setVal('year', y)
    setVal('semester', '')
  }

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(studentRegisterSchema),
  })

  const captureWebcam = useCallback(() => {
    const imgSrc = webcamRef.current?.getScreenshot()
    if (!imgSrc) return
    setPhoto(imgSrc)
    // Convert base64 to File
    fetch(imgSrc).then(r => r.blob()).then(blob => {
      setPhotoFile(new File([blob], 'webcam-selfie.jpg', { type: 'image/jpeg' }))
    })
  }, [])

  const handleFileChange = (e) => {
    const f = e.target.files[0]
    if (!f) return
    setPhotoFile(f)
    setPhoto(URL.createObjectURL(f))
  }

  const onSubmit = async (data) => {
    if (!photoFile) {
      toast.error('Please provide a profile photo with your face')
      return
    }
    const formData = new FormData()
    Object.entries(data).forEach(([k, v]) => v && formData.append(k, v))
    formData.append('profile_picture', photoFile)
    try {
      await studentApi.register(formData)
      setDone(true)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed')
    }
  }

  if (done) {
    return (
      <AuthCard title="Verify Your Email" subtitle="Almost there!">
        <div className="text-center py-6 space-y-4">
          <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <p className="text-gray-600">Check your email for a verification link. Once verified, you can log in.</p>
          <Link to="/student/login" className="btn-primary inline-flex justify-center w-full">Go to Login</Link>
        </div>
      </AuthCard>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 flex items-center justify-center p-4 pt-24">
      <Navbar />
      <motion.div variants={cardVariants} initial="hidden" animate="show" className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-2xl flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="font-heading font-black text-2xl text-gradient">AttendAI</span>
          </div>
          <h1 className="text-2xl font-heading font-bold text-gray-900">Student Registration</h1>
          <p className="text-gray-500 text-sm mt-1">Create your account to track attendance</p>
        </div>

        <div className="card shadow-xl border-0">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Input label="Full Name" placeholder="Enter Your Name" icon={<User className="w-4 h-4" />} error={errors.full_name?.message} {...register('full_name')} />
              </div>
              <Input label="University Number" placeholder="eg. 22EUCEC024" error={errors.university_number?.message} {...register('university_number')} />
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Branch <span className="text-red-500">*</span></label>
                <select
                  className={`input-field ${errors.course ? 'border-red-400' : ''}`}
                  {...register('course')}
                  value={selBranch}
                  onChange={(e) => { setSelBranch(e.target.value); setValue('course', e.target.value) }}
                >
                  <option value="">Select Branch</option>
                  {getLiveBranches().map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
                {errors.course && <p className="mt-1 text-xs text-red-500">{errors.course.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Year <span className="text-red-500">*</span></label>
                <select
                  className={`input-field ${errors.year ? 'border-red-400' : ''}`}
                  {...register('year')}
                  value={selYear}
                  onChange={(e) => handleYearChange(e.target.value, setValue)}
                >
                  <option value="">Select Year</option>
                  {YEAR_OPTIONS.map((y) => <option key={y.value} value={y.value}>{y.label}</option>)}
                </select>
                {errors.year && <p className="mt-1 text-xs text-red-500">{errors.year.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Semester <span className="text-red-500">*</span></label>
                <select
                  className={`input-field ${errors.semester ? 'border-red-400' : ''} ${!selYear ? 'opacity-50' : ''}`}
                  {...register('semester')}
                  disabled={!selYear}
                  value={selSemester}
                  onChange={(e) => { setSelSemester(e.target.value); setValue('semester', e.target.value) }}
                >
                  <option value="">{selYear ? 'Select Semester' : 'Select year first'}</option>
                  {semesterOpts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                {errors.semester && <p className="mt-1 text-xs text-red-500">{errors.semester.message}</p>}
              </div>
              <div className="col-span-2">
                <Input label="Email" type="email" placeholder="Enter Your Email" icon={<Mail className="w-4 h-4" />} error={errors.email?.message} {...register('email')} />
              </div>
              <div className="col-span-2">
                <Input label="Phone (optional)" placeholder="Enter Your Number" icon={<Phone className="w-4 h-4" />} {...register('phone_number')} />
              </div>
            </div>

            {/* Photo section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Profile Photo <span className="text-red-500">*</span>
                <span className="text-gray-400 font-normal ml-1">(must show your face clearly)</span>
              </label>

              <div className="flex gap-2 mb-3">
                <button type="button" onClick={() => setPhotoMode('upload')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border text-sm font-medium transition-all ${photoMode === 'upload' ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                  <Upload className="w-4 h-4" /> Upload
                </button>
                <button type="button" onClick={() => setPhotoMode('webcam')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border text-sm font-medium transition-all ${photoMode === 'webcam' ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                  <Camera className="w-4 h-4" /> Webcam
                </button>
              </div>

              {photo ? (
                <div className="relative">
                  <img src={photo} alt="Preview" className="w-full h-48 object-cover rounded-xl border border-primary-200" />
                  <button type="button" onClick={() => { setPhoto(null); setPhotoFile(null) }}
                    className="absolute top-2 right-2 w-7 h-7 bg-white rounded-full shadow flex items-center justify-center hover:bg-red-50 text-gray-500 hover:text-red-500">
                    <X className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-white/90 rounded-lg px-2 py-1">
                    <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                    <span className="text-xs text-gray-700 font-medium">Photo selected</span>
                  </div>
                </div>
              ) : photoMode === 'webcam' ? (
                <div className="space-y-2">
                  <div className="rounded-xl overflow-hidden border border-primary-200">
                    <Webcam ref={webcamRef} screenshotFormat="image/jpeg" className="w-full" videoConstraints={{ facingMode: 'user' }} />
                  </div>
                  <Button type="button" onClick={captureWebcam} variant="secondary" className="w-full justify-center">
                    <Camera className="w-4 h-4" /> Capture Photo
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 h-40 border-2 border-dashed border-primary-200 rounded-xl bg-primary-50/50 cursor-pointer hover:border-primary-400 transition-colors">
                  <Upload className="w-8 h-8 text-primary-400" />
                  <span className="text-sm text-gray-500">Click to upload a photo</span>
                  <span className="text-xs text-gray-400">JPG, PNG up to 10MB</span>
                  <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                </label>
              )}
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full justify-center">
              Create Account
            </Button>
            <p className="text-center text-sm text-gray-500">
              Already registered?{' '}
              <Link to="/student/login" className="text-primary-600 font-semibold hover:underline">Login</Link>
            </p>
          </form>
        </div>
      </motion.div>
    </div>
  )
}
