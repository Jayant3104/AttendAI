import { format, formatDistance, parseISO, isValid } from 'date-fns'

export const formatDate = (date, fmt = 'MMM dd, yyyy') => {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return '—'
  return format(d, fmt)
}

export const formatDateTime = (date) => formatDate(date, 'MMM dd, yyyy h:mm a')

export const formatRelative = (date) => {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return '—'
  return formatDistance(d, new Date(), { addSuffix: true })
}

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export const YEAR_OPTIONS = [
  { value: '1st', label: '1st Year' },
  { value: '2nd', label: '2nd Year' },
  { value: '3rd', label: '3rd Year' },
  { value: '4th', label: '4th Year' },
]

export const SEMESTER_OPTIONS = [
  { value: '1st', label: '1st Semester' },
  { value: '2nd', label: '2nd Semester' },
  { value: '3rd', label: '3rd Semester' },
  { value: '4th', label: '4th Semester' },
  { value: '5th', label: '5th Semester' },
  { value: '6th', label: '6th Semester' },
  { value: '7th', label: '7th Semester' },
  { value: '8th', label: '8th Semester' },
]

export const getAttendanceColor = (pct) => {
  if (pct >= 85) return 'text-green-600'
  if (pct >= 75) return 'text-yellow-600'
  return 'text-red-600'
}

export const getAttendanceBg = (pct) => {
  if (pct >= 85) return 'bg-green-50 border-green-200'
  if (pct >= 75) return 'bg-yellow-50 border-yellow-200'
  return 'bg-red-50 border-red-200'
}
