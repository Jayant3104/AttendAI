import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  sessions: [],
  currentSession: null,
  filters: {
    course: '',
    year: '',
    semester: '',
    subject: '',
    dateFrom: '',
    dateTo: '',
  },
  pagination: {
    page: 1,
    perPage: 20,
    total: 0,
    totalPages: 0,
  },
  isProcessing: false,
}

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState,
  reducers: {
    setSessions(state, action) {
      state.sessions = action.payload.items || []
      state.pagination = {
        page: action.payload.page,
        perPage: action.payload.per_page,
        total: action.payload.total,
        totalPages: action.payload.total_pages,
      }
    },
    setCurrentSession(state, action) {
      state.currentSession = action.payload
    },
    updateCurrentSession(state, action) {
      if (state.currentSession) {
        state.currentSession = { ...state.currentSession, ...action.payload }
      }
    },
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload }
    },
    resetFilters(state) {
      state.filters = initialState.filters
    },
    setIsProcessing(state, action) {
      state.isProcessing = action.payload
    },
    updateSessionRecord(state, action) {
      const { studentId, status } = action.payload
      if (state.currentSession?.records) {
        const record = state.currentSession.records.find(r => r.student_id === studentId)
        if (record) {
          record.status = status
          record.overridden_by_faculty = true
        }
      }
    },
  },
})

export const {
  setSessions,
  setCurrentSession,
  updateCurrentSession,
  setFilters,
  resetFilters,
  setIsProcessing,
  updateSessionRecord,
} = attendanceSlice.actions

export default attendanceSlice.reducer
