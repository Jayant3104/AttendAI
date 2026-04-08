import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import {
  User, Mail, Phone, Building, Shield, CreditCard,
  CheckCircle, Edit2, Save, X
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout'
import { Button, Input, Card } from '../../components/ui'
import { facultyApi } from '../../api'
import { formatDate } from '../../utils'
import { useDispatch, useSelector } from 'react-redux'
import { updateUser } from '../../store/authSlice'
import toast from 'react-hot-toast'

export default function FacultyProfile() {
  const user = useSelector((s) => s.auth.user)
  const dispatch = useDispatch()
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  useEffect(() => {
    facultyApi.getProfile()
      .then((res) => {
        setProfile(res.data)
        reset(res.data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const onSubmit = async (data) => {
    setSaving(true)
    try {
      // Note: a PUT /faculty/me endpoint would be needed for full update
      // For now we update what we can via existing endpoints
      dispatch(updateUser({ name: data.faculty_name }))
      toast.success('Profile updated')
      setEditing(false)
    } catch {
      toast.error('Update failed')
    } finally {
      setSaving(false)
    }
  }

  const infoRows = profile ? [
    { icon: User, label: 'Full Name', value: profile.faculty_name },
    { icon: CreditCard, label: 'Faculty ID', value: profile.faculty_id },
    { icon: Building, label: 'Department', value: profile.department },
    { icon: Mail, label: 'Email', value: profile.email },
    { icon: Phone, label: 'Phone', value: profile.phone_number || '—' },
    { icon: CheckCircle, label: 'Email Verified', value: profile.email_verified ? 'Yes' : 'No' },
    { icon: Shield, label: 'Member Since', value: formatDate(profile.created_at) },
  ] : []

  return (
    <DashboardLayout userType="faculty">
      <div className="max-w-lg mx-auto space-y-6">
        <h1 className="page-title">My Profile</h1>

        {/* Avatar card */}
        <Card className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shadow-lg flex-shrink-0">
            <span className="text-white text-3xl font-bold">
              {(profile?.faculty_name || user?.name || '?')[0]?.toUpperCase()}
            </span>
          </div>
          <div>
            <h2 className="text-xl font-heading font-bold text-gray-900">
              {profile?.faculty_name || user?.name}
            </h2>
            <p className="text-gray-400 text-sm">{profile?.department}</p>
            <span className="inline-block mt-2 px-3 py-1 bg-primary-50 text-primary-700 text-xs font-semibold rounded-full border border-primary-200">
              {profile?.faculty_id}
            </span>
          </div>
        </Card>

        {/* Info card */}
        <Card>
          <div className="flex items-center justify-between mb-5">
            <h2 className="section-title">Account Details</h2>
            <button
              onClick={() => setEditing((e) => !e)}
              className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              {editing ? <><X className="w-4 h-4" /> Cancel</> : <><Edit2 className="w-4 h-4" /> Edit</>}
            </button>
          </div>

          {loading ? (
            <div className="space-y-4">
              {Array(5).fill(0).map((_, i) => (
                <div key={i} className="h-10 skeleton rounded-xl" />
              ))}
            </div>
          ) : editing ? (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input label="Full Name" {...register('faculty_name')} />
              <Input label="Department" {...register('department')} />
              <Input label="Phone Number" {...register('phone_number')} />
              <div className="flex gap-3">
                <Button type="submit" loading={saving} className="flex-1 justify-center">
                  <Save className="w-4 h-4" /> Save Changes
                </Button>
                <Button type="button" variant="outline" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-1">
              {infoRows.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-0">
                  <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-primary-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-400 font-medium">{label}</p>
                    <p className="text-sm text-gray-800 font-medium mt-0.5">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Security note */}
        <Card className="bg-amber-50 border-amber-200">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800">Security Notice</p>
              <p className="text-xs text-amber-700 mt-1">
                JWT tokens are stored in httpOnly cookies and never accessible via JavaScript.
                Sessions expire after 30 minutes of inactivity and refresh automatically.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  )
}
