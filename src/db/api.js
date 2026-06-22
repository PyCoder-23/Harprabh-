// ==========================================
// Harprabh Group — API Client
// Replaces the old localStorage database.js
// ==========================================

const getToken = () => localStorage.getItem('hgp_token');

const request = async (endpoint, options = {}) => {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`/api${endpoint}`, { ...options, headers });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'API Request Failed');
  }

  return data;
};

const api = {
  // ---- Auth ----
  loginUser: (username, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  getCurrentUser: () => request('/auth/me', { method: 'GET' }),
  resetPassword: (newPassword) => request('/auth/reset-password', { method: 'PUT', body: JSON.stringify({ newPassword }) }),

  // ---- Users ----
  getUsers: () => request('/users', { method: 'GET' }),
  createUser: (userData) => request('/users', { method: 'POST', body: JSON.stringify(userData) }),
  updateUser: (id, userData) => request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(userData) }),
  deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),
  forcePasswordReset: (id) => request(`/users/${id}/force-reset`, { method: 'PUT' }),

  // ---- Groups ----
  getGroups: () => request('/groups', { method: 'GET' }),
  createGroup: (name) => request('/groups', { method: 'POST', body: JSON.stringify({ name }) }),
  updateGroup: (id, name) => request(`/groups/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteGroup: (id) => request(`/groups/${id}`, { method: 'DELETE' }),

  // ---- Subjects ----
  getSubjects: () => request('/subjects', { method: 'GET' }),
  createSubject: (name) => request('/subjects', { method: 'POST', body: JSON.stringify({ name }) }),
  updateSubject: (id, name) => request(`/subjects/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteSubject: (id) => request(`/subjects/${id}`, { method: 'DELETE' }),

  // ---- Tests ----
  getTests: () => request('/tests', { method: 'GET' }),
  getTestById: (id) => request(`/tests/${id}`, { method: 'GET' }),
  getTestStats: (id) => request(`/tests/${id}/stats`, { method: 'GET' }),
  createTest: (testData) => request('/tests', { method: 'POST', body: JSON.stringify(testData) }),
  updateTest: (id, testData) => request(`/tests/${id}`, { method: 'PUT', body: JSON.stringify(testData) }),
  deleteTest: (id) => request(`/tests/${id}`, { method: 'DELETE' }),

  // ---- Submissions ----
  getSubmissions: () => request('/submissions', { method: 'GET' }),
  submitTestAttempt: (attemptData) => request('/submissions', { method: 'POST', body: JSON.stringify(attemptData) }),

  // ---- Recordings ----
  uploadRecordingSegment: (formData) => {
    // Cannot use the standard request() wrapper because FormData must NOT have Content-Type: application/json
    // The browser sets the correct multipart/form-data boundary automatically when we omit Content-Type.
    const token = localStorage.getItem('hgp_token');
    return fetch('/api/recordings/segment', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    }).then(res => {
      if (!res.ok) return res.json().then(d => { throw new Error(d.error || 'Upload failed'); });
      return res.json();
    });
  },
  processRecordings: (testId, submissionId) => request('/recordings/process', { method: 'POST', body: JSON.stringify({ testId, submissionId }) }),
  getRecording: (submissionId) => request(`/recordings/${submissionId}`, { method: 'GET' }),

  // ---- Announcements ----
  getAnnouncements: () => request('/announcements', { method: 'GET' }),
  createAnnouncement: (announcementData) => request('/announcements', { method: 'POST', body: JSON.stringify(announcementData) }),

  // ---- Resources ----
  getResources: () => request('/resources', { method: 'GET' }),
  uploadResource: (resourceData) => request('/resources', { method: 'POST', body: JSON.stringify(resourceData) }),

  // ---- Logs ----
  getActivityLogs: () => request('/logs', { method: 'GET' }),
};

export default api;
