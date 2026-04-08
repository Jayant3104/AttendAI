import api from './axios'

export const adminApi = {
  // Auth
  login: (data) => api.post('/admin/login', data),
  logout: () => api.post('/admin/logout'),

  // Stats
  getStats: () => api.get('/admin/stats'),

  // Faculty
  getFaculty: () => api.get('/admin/faculty'),
  deleteFaculty: (id) => api.delete(`/admin/faculty/${id}`),
  toggleFacultyActive: (id) => api.patch(`/admin/faculty/${id}/toggle-active`),
  verifyFacultyEmail: (id) => api.patch(`/admin/faculty/${id}/verify-email`),
  resetFacultyPassword: (id) => api.patch(`/admin/faculty/${id}/reset-password`),

  // Students
  getStudents: () => api.get('/admin/students'),
  deleteStudent: (id) => api.delete(`/admin/students/${id}`),
  toggleStudentActive: (id) => api.patch(`/admin/students/${id}/toggle-active`),
  verifyStudentEmail: (id) => api.patch(`/admin/students/${id}/verify-email`),

  // Sessions
  getSessions: () => api.get('/admin/sessions'),
  deleteSession: (id) => api.delete(`/admin/sessions/${id}`),
  deleteAllSessions: () => api.delete('/admin/sessions/bulk/all'),

  // System
  unlockAllSessions: () => api.delete('/admin/system/unlock-all-sessions'),
  clearAllRecords: () => api.delete('/admin/system/clear-records'),
}
