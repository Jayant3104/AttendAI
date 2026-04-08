import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload, Image as ImageIcon, X, CheckCircle, XCircle,
  AlertCircle, Lock, UserCheck, UserX, RefreshCw
} from 'lucide-react'
import { Button, Badge, Modal } from '../ui'
import { attendanceApi } from '../../api'
import toast from 'react-hot-toast'

// ─── GroupPhotoUpload ─────────────────────────────────────────────────────────

export function GroupPhotoUpload({ onFileSelect, file, onClear }) {
  const onDrop = useCallback((accepted) => {
    if (accepted[0]) onFileSelect(accepted[0])
  }, [onFileSelect])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024,
  })

  return (
    <div className="space-y-3">
      {!file ? (
        <div
          {...getRootProps()}
          className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-200 ${
            isDragActive
              ? 'border-primary-500 bg-primary-50 scale-[1.01]'
              : 'border-primary-200 bg-primary-50/50 hover:border-primary-400 hover:bg-primary-50'
          }`}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-primary-100 flex items-center justify-center">
              <Upload className="w-7 h-7 text-primary-500" />
            </div>
            <div>
              <p className="font-semibold text-gray-700">
                {isDragActive ? 'Drop image here' : 'Drop group photo or click to upload'}
              </p>
              <p className="text-sm text-gray-400 mt-1">JPG, PNG, WebP up to 50MB</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative rounded-2xl overflow-hidden border border-primary-200 shadow-md">
          <img
            src={URL.createObjectURL(file)}
            alt="Group photo preview"
            className="w-full max-h-80 object-cover"
          />
          <div className="absolute top-3 right-3">
            <button
              onClick={onClear}
              className="w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-red-50 text-gray-500 hover:text-red-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-4">
            <div className="flex items-center gap-2 text-white">
              <ImageIcon className="w-4 h-4" />
              <span className="text-sm font-medium truncate">{file.name}</span>
              <span className="text-xs text-white/60">({(file.size / 1024 / 1024).toFixed(1)} MB)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── AttendanceResults ────────────────────────────────────────────────────────

export function AttendanceResults({ session, onOverride }) {
  if (!session?.records?.length) {
    return (
      <div className="text-center py-10 text-gray-400">
        <AlertCircle className="w-10 h-10 mx-auto mb-2 text-gray-300" />
        <p>No records found for this session</p>
      </div>
    )
  }

  const present = session.records.filter((r) => r.status === 'present')
  const absent = session.records.filter((r) => r.status === 'absent')
  const locked = session.is_locked

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-heading font-bold text-green-700">{session.present_count}</p>
          <p className="text-xs text-green-600 font-medium">Present</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-heading font-bold text-red-700">{session.absent_count}</p>
          <p className="text-xs text-red-600 font-medium">Absent</p>
        </div>
        <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-heading font-bold text-primary-700">
            {session.total_students > 0
              ? Math.round((session.present_count / session.total_students) * 100)
              : 0}%
          </p>
          <p className="text-xs text-primary-600 font-medium">Attendance</p>
        </div>
      </div>

      {locked && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-500 text-sm">
          <Lock className="w-4 h-4" />
          <span>Session locked — overrides disabled after 24 hours</span>
        </div>
      )}

      {/* Present */}
      {present.length > 0 && (
        <div>
          <h4 className="font-semibold text-green-700 flex items-center gap-2 mb-3">
            <UserCheck className="w-4 h-4" />
            Present ({present.length})
          </h4>
          <div className="space-y-2">
            {present.map((record) => (
              <RecordRow key={record.id} record={record} locked={locked} onOverride={onOverride} />
            ))}
          </div>
        </div>
      )}

      {/* Absent */}
      {absent.length > 0 && (
        <div>
          <h4 className="font-semibold text-red-700 flex items-center gap-2 mb-3">
            <UserX className="w-4 h-4" />
            Absent ({absent.length})
          </h4>
          <div className="space-y-2">
            {absent.map((record) => (
              <RecordRow key={record.id} record={record} locked={locked} onOverride={onOverride} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── RecordRow ─────────────────────────────────────────────────────────────

function RecordRow({ record, locked, onOverride }) {
  const isPresent = record.status === 'present'

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex items-center gap-3 p-3 rounded-xl border ${
        isPresent ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'
      }`}
    >
      {record.profile_picture_url ? (
        <img src={record.profile_picture_url} alt="" className="w-9 h-9 rounded-full object-cover flex-shrink-0" />
      ) : (
        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
          isPresent ? 'bg-green-200 text-green-700' : 'bg-red-200 text-red-700'
        }`}>
          {record.student_name?.[0]?.toUpperCase() || '?'}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800 truncate">{record.student_name}</p>
        <p className="text-xs text-gray-500">{record.university_number}</p>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {record.confidence_score && (
          <span className="text-xs text-gray-400">{record.confidence_score.toFixed(1)}%</span>
        )}
        {record.overridden_by_faculty && (
          <span className="text-xs text-indigo-500 font-medium">Override</span>
        )}
        {!locked && onOverride && (
          <button
            onClick={() => onOverride(record.student_id, isPresent ? 'absent' : 'present')}
            className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors ${
              isPresent
                ? 'bg-red-100 text-red-600 hover:bg-red-200'
                : 'bg-green-100 text-green-600 hover:bg-green-200'
            }`}
          >
            Mark {isPresent ? 'Absent' : 'Present'}
          </button>
        )}
        {isPresent ? (
          <CheckCircle className="w-4 h-4 text-green-500" />
        ) : (
          <XCircle className="w-4 h-4 text-red-500" />
        )}
      </div>
    </motion.div>
  )
}

// ─── SessionCard ──────────────────────────────────────────────────────────────

export function SessionCard({ session, onClick }) {
  const pct = session.total_students > 0
    ? Math.round((session.present_count / session.total_students) * 100)
    : 0

  const statusColors = {
    done: 'badge-present',
    processing: 'badge-processing',
    pending: 'badge-pending',
    failed: 'badge-absent',
  }

  return (
    <motion.div
      whileHover={{ y: -2 }}
      onClick={onClick}
      className="card hover:shadow-card-hover cursor-pointer transition-all duration-300 space-y-3"
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-heading font-bold text-gray-900">{session.subject}</h3>
          <p className="text-sm text-gray-500">{session.course} · {session.year} · {session.semester}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={statusColors[session.processing_status] || 'badge-pending'}>
            {session.processing_status}
          </span>
          {session.is_locked && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Lock className="w-3 h-3" /> Locked
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4 text-sm">
        <span className="flex items-center gap-1 text-green-600">
          <CheckCircle className="w-3.5 h-3.5" /> {session.present_count}
        </span>
        <span className="flex items-center gap-1 text-red-500">
          <XCircle className="w-3.5 h-3.5" /> {session.absent_count}
        </span>
        <span className="text-gray-400">/ {session.total_students}</span>
        <span className={`ml-auto font-semibold ${pct >= 75 ? 'text-green-600' : 'text-red-500'}`}>
          {pct}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${pct >= 75 ? 'bg-green-400' : 'bg-red-400'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </motion.div>
  )
}
