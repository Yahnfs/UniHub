const BASE = '/api'

function getToken() {
  return localStorage.getItem('unihub_token')
}

async function request(path, options = {}) {
  const token = getToken()
  const headers = { 'Content-Type': 'application/json', ...options.headers }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Erro desconhecido' }))
    throw new Error(err.detail || 'Erro na requisição')
  }
  return res.json()
}

export const api = {
  // Auth
  loginAdmin: (data) => request('/auth/admin/login', { method: 'POST', body: JSON.stringify(data) }),
  loginProfessor: (data) => request('/auth/professor/login', { method: 'POST', body: JSON.stringify(data) }),
  loginStudent: (data) => request('/auth/student/login', { method: 'POST', body: JSON.stringify(data) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),

  // Registration
  registerStudent: (data) => request('/register/student', { method: 'POST', body: JSON.stringify(data) }),
  registerVeteran: (data) => request('/register/veteran', { method: 'POST', body: JSON.stringify(data) }),

  // Admin
  createProfessor: (data) => request('/admin/professors', { method: 'POST', body: JSON.stringify(data) }),
  getAllAccounts: () => request('/admin/accounts'),
  deleteAccount: (accountType, accountId, securityPassword) =>
    request(`/admin/accounts/${accountType}/${accountId}`, {
      method: 'DELETE',
      body: JSON.stringify({ security_password: securityPassword }),
    }),

  // Professors
  getProfessors: () => request('/professors'),
  getProfessor: (id) => request(`/professors/${id}`),

  // Professor token
  getProfessorToken: () => request('/professor/token'),
  refreshProfessorToken: () => request('/professor/token/refresh', { method: 'POST' }),

  // Users
  getUsers: (role) => request(`/users${role ? `?role=${role}` : ''}`),
  getUser: (id) => request(`/users/${id}`),
  updateUser: (id, data) => request(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  searchVeterans: (q) => request(`/veterans/search?q=${encodeURIComponent(q)}`),

  // Activities
  getActivities: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return request(`/activities${qs ? `?${qs}` : ''}`)
  },
  getActivity: (id) => request(`/activities/${id}`),
  createActivity: (data) => request('/activities', { method: 'POST', body: JSON.stringify(data) }),
  createWeeklyActivity: (data) => request('/activities/weekly', { method: 'POST', body: JSON.stringify(data) }),
  professorReview: (id, accHours, decision) => request(`/activities/${id}/professor-review`, { method: 'PATCH', body: JSON.stringify({ acc_hours: accHours, decision }) }),
  adminReview: (id, accHours, decision) => request(`/activities/${id}/admin-review`, { method: 'PATCH', body: JSON.stringify({ acc_hours: accHours, decision }) }),
  toggleActivityActive: (id) => request(`/activities/${id}/toggle-active`, { method: 'PATCH' }),

  // Enrollments
  getEnrollments: (activityId) => request(`/activities/${activityId}/enrollments`),
  enroll: (data) => request('/enrollments', { method: 'POST', body: JSON.stringify(data) }),
  getMyEnrollments: (userId) => request(`/users/${userId}/enrollments`),
  getAccSummary: (userId) => request(`/users/${userId}/acc-summary`),

  // Password recovery
  requestPasswordReset: (data) => request('/auth/password-reset/request', { method: 'POST', body: JSON.stringify(data) }),
  confirmPasswordReset: (data) => request('/auth/password-reset/confirm', { method: 'POST', body: JSON.stringify(data) }),

  // Mentoring (contact veteran)
  createMentoringRequest: (data) => request('/mentoring-requests', { method: 'POST', body: JSON.stringify(data) }),

  // Doubts
  getDoubts: () => request('/doubts'),
  postDoubt: (data) => request('/doubts', { method: 'POST', body: JSON.stringify(data) }),

  // Stats
  getStats: () => request('/stats'),
}
