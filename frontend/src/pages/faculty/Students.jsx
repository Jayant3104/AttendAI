import { useEffect, useState, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  Search, Upload, Trash2, CheckCircle, XCircle,
  Filter, RefreshCw, AlertTriangle, UserPlus, Download
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout'
import { Button, Input, Select, Card, Skeleton, EmptyState, ConfirmDialog, Badge } from '../../components/ui'
import { facultyApi } from '../../api'
import { formatDate, YEAR_OPTIONS, SEMESTER_OPTIONS } from '../../utils'
import { useDebounce } from '../../hooks'
import toast from 'react-hot-toast'

export default function Students() {
  const [students, setStudents] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ course: '', year: '', semester: '' })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [selected, setSelected] = useState(new Set())
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const fileRef = useRef()
  const debouncedSearch = useDebounce(search, 400)

  const load = async (p = page) => {
    setLoading(true)
    try {
      const { data } = await facultyApi.getStudents({
        page: p,
        per_page: 50,
        search: debouncedSearch || undefined,
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v)),
      })
      setStudents(data.items)
      setTotal(data.total)
      setTotalPages(data.total_pages)
    } catch {
      toast.error('Failed to load students')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(1); setPage(1) }, [debouncedSearch, filters])
  useEffect(() => { load(page) }, [page])

  const handleDelete = async () => {
    try {
      await facultyApi.deleteStudent(deleteTarget.id)
      toast.success(`${deleteTarget.full_name} removed`)
      setDeleteTarget(null)
      load()
    } catch {
      toast.error('Failed to remove student')
    }
  }

  const handleBulkDelete = async () => {
    try {
      await Promise.all([...selected].map((id) => facultyApi.deleteStudent(id)))
      toast.success(`${selected.size} students removed`)
      setSelected(new Set())
      setBulkDeleteOpen(false)
      load()
    } catch {
      toast.error('Bulk delete failed')
    }
  }

  const handleImport = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    try {
      const { data } = await facultyApi.importExcel(f)
      toast.success(data.message)
      if (data.errors?.length) {
        data.errors.forEach((err) => toast.error(err, { duration: 5000 }))
      }
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Import failed')
    }
    e.target.value = ''
  }

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    setSelected((prev) =>
      prev.size === students.length ? new Set() : new Set(students.map((s) => s.id))
    )
  }

  return (
    <DashboardLayout userType="faculty">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Students</h1>
            <p className="text-gray-400 text-sm mt-1">{total} total students registered</p>
          </div>
          <div className="flex gap-2">
            {selected.size > 0 && (
              <Button variant="danger" onClick={() => setBulkDeleteOpen(true)}>
                <Trash2 className="w-4 h-4" /> Delete ({selected.size})
              </Button>
            )}
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload className="w-4 h-4" /> Import Excel
            </Button>
            <input ref={fileRef} type="file" accept=".xlsx" className="hidden" onChange={handleImport} />
          </div>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="flex-1 min-w-48">
              <Input
                placeholder="Search by name, email, ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                icon={<Search className="w-4 h-4" />}
              />
            </div>
            <Input
              placeholder="Course"
              value={filters.course}
              onChange={(e) => setFilters((f) => ({ ...f, course: e.target.value }))}
              className="w-44"
            />
            <Select
              options={YEAR_OPTIONS}
              placeholder="All Years"
              value={filters.year}
              onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
              className="w-36"
            />
            <Select
              options={SEMESTER_OPTIONS}
              placeholder="All Semesters"
              value={filters.semester}
              onChange={(e) => setFilters((f) => ({ ...f, semester: e.target.value }))}
              className="w-40"
            />
            <Button
              variant="ghost"
              onClick={() => { setFilters({ course: '', year: '', semester: '' }); setSearch('') }}
            >
              <RefreshCw className="w-4 h-4" /> Reset
            </Button>
          </div>
        </Card>

        {/* Table */}
        <Card className="p-0 overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array(8).fill(0).map((_, i) => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : students.length === 0 ? (
            <EmptyState
              icon={UserPlus}
              title="No students found"
              description={search || Object.values(filters).some(Boolean) ? 'Try adjusting your filters' : 'Import students via Excel or wait for registrations'}
              action={
                <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                  <Upload className="w-4 h-4" /> Import Excel
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="p-4 w-10">
                      <input
                        type="checkbox"
                        checked={selected.size === students.length && students.length > 0}
                        onChange={toggleAll}
                        className="rounded accent-primary-600"
                      />
                    </th>
                    {['Student', 'Univ. No.', 'Course', 'Year', 'Sem.', 'Email', 'Face', 'Joined', ''].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <motion.tr
                      key={student.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`border-b border-gray-50 hover:bg-primary-50/40 transition-colors ${selected.has(student.id) ? 'bg-primary-50' : ''}`}
                    >
                      <td className="p-4">
                        <input
                          type="checkbox"
                          checked={selected.has(student.id)}
                          onChange={() => toggleSelect(student.id)}
                          className="rounded accent-primary-600"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                            {student.profile_picture_url ? (
                              <img src={student.profile_picture_url} className="w-8 h-8 rounded-full object-cover" alt="" />
                            ) : (
                              <span className="text-primary-700 text-xs font-bold">{student.full_name[0]}</span>
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{student.full_name}</p>
                            <p className="text-xs text-gray-400">{student.phone_number || '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 font-mono">{student.university_number}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 max-w-32 truncate">{student.course}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{student.year}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{student.semester}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 max-w-40 truncate">{student.email}</td>
                      <td className="px-4 py-3">
                        {student.has_face_embedding ? (
                          <span className="flex items-center gap-1 text-xs text-green-600">
                            <CheckCircle className="w-3.5 h-3.5" /> Ready
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-orange-500">
                            <AlertTriangle className="w-3.5 h-3.5" /> Missing
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">{formatDate(student.created_at)}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setDeleteTarget(student)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
              <p className="text-sm text-gray-400">
                Page {page} of {totalPages} · {total} students
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Student"
        message={`Are you sure you want to remove ${deleteTarget?.full_name}? This action cannot be undone.`}
        confirmLabel="Remove"
        danger
      />
      <ConfirmDialog
        isOpen={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title="Remove Selected Students"
        message={`Remove ${selected.size} students permanently?`}
        confirmLabel="Remove All"
        danger
      />
    </DashboardLayout>
  )
}
