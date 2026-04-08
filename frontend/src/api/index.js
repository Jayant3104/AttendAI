import api from './axios'

// ─── Auth API ───────────────────────────────────────────────────────────────

export const authApi = {
  facultyLogin: (data) => api.post('/auth/faculty-login', data),
  studentLogin: (data) => api.post('/auth/student-login', data),
  logout: () => api.post('/auth/logout'),
  refresh: () => api.post('/auth/refresh'),
  verifyEmail: (token, type) => api.get(`/auth/verify-email?token=${token}&type=${type}`),
  resendVerification: (email, userType) =>
    api.post(`/auth/resend-verification?email=${encodeURIComponent(email)}&user_type=${userType}`),
}

// ─── Faculty API ─────────────────────────────────────────────────────────────

export const facultyApi = {
  register: (data) => api.post('/faculty/register', data),
  getProfile: () => api.get('/faculty/me'),
  getDashboardStats: () => api.get('/faculty/dashboard/stats'),
  getStudents: (params) => api.get('/faculty/students', { params }),
  deleteStudent: (id) => api.delete(`/faculty/students/${id}`),
  importExcel: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/faculty/students/import-excel', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

// ─── Student API ──────────────────────────────────────────────────────────────

export const studentApi = {
  register: (formData) =>
    api.post('/students/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getProfile: () => api.get('/students/me'),
  updateProfile: (data) => api.put('/students/me', data),
  updatePhoto: (file) => {
    const formData = new FormData()
    formData.append('photo', file)
    return api.put('/students/me/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  addFaceAngle: (file, angle) => {
    const formData = new FormData()
    formData.append('photo', file)
    formData.append('angle', angle)
    return api.post('/students/me/embeddings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  getAttendanceSummary: () => api.get('/students/attendance/summary'),
  getStudentReport: (id) => api.get(`/students/${id}/report`),
}

// ─── Attendance API ──────────────────────────────────────────────────────────

export const attendanceApi = {
  takeAttendance: (formData) =>
    api.post('/attendance/take', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getSession: (id) => api.get(`/attendance/session/${id}`),
  getSessions: (params) => api.get('/attendance/sessions', { params }),
  overrideRecord: (sessionId, studentId, status) =>
    api.patch(`/attendance/session/${sessionId}/record/${studentId}`, null, {
      params: { status },
    }),
  notifyAbsent: (sessionId) => api.post(`/attendance/session/${sessionId}/notify-absent`),
  getAnalytics: () => api.get('/attendance/analytics'),
  exportExcel: (params) =>
    api.get('/attendance/export/excel', {
      params,
      responseType: 'blob',
    }),
  exportPdf: (params) =>
    api.get('/attendance/export/pdf', {
      params,
      responseType: 'blob',
    }),
}
