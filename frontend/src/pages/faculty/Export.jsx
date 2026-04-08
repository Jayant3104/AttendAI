import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Download, FileSpreadsheet, FileText, Filter,
  RefreshCw, Info
} from 'lucide-react'
import { DashboardLayout } from '../../components/layout'
import { Button, Input, Select, Card } from '../../components/ui'
import { attendanceApi } from '../../api'
import { YEAR_OPTIONS, SEMESTER_OPTIONS, downloadBlob } from '../../utils'
import toast from 'react-hot-toast'

export default function Export() {
  const [filters, setFilters] = useState({
    course: '', year: '', semester: '',
    subject: '', date_from: '', date_to: '',
  })
  const [excelLoading, setExcelLoading] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)

  const setFilter = (key) => (e) =>
    setFilters((f) => ({ ...f, [key]: e.target.value }))

  const buildParams = () =>
    Object.fromEntries(Object.entries(filters).filter(([, v]) => v))

  const downloadExcel = async () => {
    setExcelLoading(true)
    try {
      const res = await attendanceApi.exportExcel(buildParams())
      downloadBlob(res.data, 'attendance_report.xlsx')
      toast.success('Excel report downloaded!')
    } catch {
      toast.error('Export failed — no sessions match the filters')
    } finally {
      setExcelLoading(false)
    }
  }

  const downloadPdf = async () => {
    setPdfLoading(true)
    try {
      const res = await attendanceApi.exportPdf(buildParams())
      downloadBlob(res.data, 'attendance_report.pdf')
      toast.success('PDF report downloaded!')
    } catch {
      toast.error('Export failed — no sessions match the filters')
    } finally {
      setPdfLoading(false)
    }
  }

  const resetFilters = () =>
    setFilters({ course:'',year:'',semester:'',subject:'',date_from:'',date_to:'' })

  const activeFilters = Object.values(filters).filter(Boolean).length

  return (
    <DashboardLayout userType="faculty">
      <div className="space-y-6 max-w-2xl mx-auto">
        <div>
          <h1 className="page-title">Export Reports</h1>
          <p className="text-gray-400 text-sm mt-1">
            Download attendance data filtered by any combination of course, subject, year and date range
          </p>
        </div>

        {/* Filters */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title flex items-center gap-2">
              <Filter className="w-4 h-4" /> Filter Data
              {activeFilters > 0 && (
                <span className="ml-1 px-2 py-0.5 text-xs bg-primary-100 text-primary-700 rounded-full font-medium">
                  {activeFilters} active
                </span>
              )}
            </h2>
            {activeFilters > 0 && (
              <button
                onClick={resetFilters}
                className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Clear all
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Course"
              placeholder="e.g. B.Sc Computer Science"
              value={filters.course}
              onChange={setFilter('course')}
            />
            <Select
              label="Year"
              options={YEAR_OPTIONS}
              placeholder="All years"
              value={filters.year}
              onChange={setFilter('year')}
            />
            <Select
              label="Semester"
              options={SEMESTER_OPTIONS}
              placeholder="All semesters"
              value={filters.semester}
              onChange={setFilter('semester')}
            />
            <Input
              label="Subject"
              placeholder="e.g. Data Structures"
              value={filters.subject}
              onChange={setFilter('subject')}
            />
            <Input
              label="From Date"
              type="date"
              value={filters.date_from}
              onChange={setFilter('date_from')}
            />
            <Input
              label="To Date"
              type="date"
              value={filters.date_to}
              onChange={setFilter('date_to')}
            />
          </div>

          {/* Info note */}
          <div className="mt-4 flex items-start gap-2 p-3 bg-primary-50 rounded-xl text-xs text-primary-700">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>
              Leave all filters empty to export all sessions. Only sessions with status <strong>done</strong> are included.
            </span>
          </div>
        </Card>

        {/* Download cards */}
        <div className="grid sm:grid-cols-2 gap-4">
          <motion.div whileHover={{ y: -3 }}>
            <Card className="border-2 border-emerald-200 bg-emerald-50 h-full flex flex-col">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-md">
                  <FileSpreadsheet className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-gray-900">Excel Report</h3>
                  <p className="text-sm text-gray-500">Filterable XLSX spreadsheet</p>
                </div>
              </div>

              <ul className="text-xs text-gray-600 space-y-1.5 mb-6 flex-1">
                {[
                  'Color-coded present (green) / absent (red)',
                  'One sheet per session with headers',
                  'Confidence scores per student',
                  'Session summary row',
                  'Sortable and filterable in Excel',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <span className="text-emerald-500 mt-0.5">✓</span>
                    {item}
                  </li>
                ))}
              </ul>

              <Button
                loading={excelLoading}
                onClick={downloadExcel}
                className="w-full justify-center bg-emerald-600 hover:bg-emerald-700 from-emerald-600 to-emerald-700"
              >
                <Download className="w-4 h-4" /> Download Excel (.xlsx)
              </Button>
            </Card>
          </motion.div>

          <motion.div whileHover={{ y: -3 }}>
            <Card className="border-2 border-red-200 bg-red-50 h-full flex flex-col">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-12 h-12 bg-red-600 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-md">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-gray-900">PDF Report</h3>
                  <p className="text-sm text-gray-500">Print-ready landscape A4</p>
                </div>
              </div>

              <ul className="text-xs text-gray-600 space-y-1.5 mb-6 flex-1">
                {[
                  'Landscape A4 format, print-ready',
                  'Color-coded attendance status cells',
                  'Indigo header with report metadata',
                  'Page numbers on every page',
                  'Alternating row colors for readability',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <span className="text-red-500 mt-0.5">✓</span>
                    {item}
                  </li>
                ))}
              </ul>

              <Button
                loading={pdfLoading}
                onClick={downloadPdf}
                variant="danger"
                className="w-full justify-center"
              >
                <Download className="w-4 h-4" /> Download PDF (.pdf)
              </Button>
            </Card>
          </motion.div>
        </div>

        {/* Keyboard hint */}
        <p className="text-center text-xs text-gray-400">
          Tip: Press <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-500 font-mono">Alt+E</kbd> from anywhere to jump to this page
        </p>
      </div>
    </DashboardLayout>
  )
}
