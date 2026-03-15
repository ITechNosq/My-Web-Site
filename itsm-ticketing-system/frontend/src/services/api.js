import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8002/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Track if we've made a successful request
let isAuthenticated = false;

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    isAuthenticated = true;
    return response;
  },
  (error) => {
    // Only redirect to login if we're already authenticated and get a 401
    // This prevents redirecting on initial load or when just trying to login
    const token = localStorage.getItem('token');
    if (error.response?.status === 401 && token && isAuthenticated) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
};

// Tickets API
export const ticketsAPI = {
  getAll: (params) => api.get('/tickets/', { params }),
  getById: (id) => api.get(`/tickets/${id}`),
  create: (data) => api.post('/tickets/', data),
  update: (id, data) => api.put(`/tickets/${id}`, data),
  getComments: (id) => api.get(`/tickets/${id}/comments`),
  addComment: (id, data) => api.post(`/tickets/${id}/comments`, data),
  getStats: () => api.get('/tickets/stats/dashboard'),
};

// Users API
export const usersAPI = {
  getAll: () => api.get('/users/'),
  getEngineers: () => api.get('/users/engineers'),
  getById: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
  resetPassword: (id, newPassword) => api.post(`/users/${id}/reset-password`, { new_password: newPassword }),
};

// Knowledge Base API
export const knowledgeAPI = {
  getAll: (params) => api.get('/knowledge-base', { params }),
  getById: (id) => api.get(`/knowledge-base/${id}`),
  create: (data) => api.post('/knowledge-base', data),
  update: (id, data) => api.put(`/knowledge-base/${id}`, data),
  delete: (id) => api.delete(`/knowledge-base/${id}`),
};

// Help Topics API
export const helpTopicsAPI = {
  getAll: () => api.get('/help-topics'),
  create: (data) => api.post('/help-topics', data),
  update: (id, data) => api.put(`/help-topics/${id}`, data),
  delete: (id) => api.delete(`/help-topics/${id}`),
};

// Departments API
export const departmentsAPI = {
  getAll: () => api.get('/departments'),
  create: (data) => api.post('/departments', data),
  delete: (id) => api.delete(`/departments/${id}`),
};

// SLA Rules API
export const slaAPI = {
  getAll: () => api.get('/sla-rules'),
  create: (data) => api.post('/sla-rules', data),
  update: (id, data) => api.put(`/sla-rules/${id}`, data),
};

// Settings API (theme, wallpaper, profile)
export const settingsAPI = {
  getUserSettings: () => api.get('/settings/user'),
  updateUserSettings: (data) => api.put('/settings/user', data),
  getDailyReport: (params) => api.get('/settings/reports/daily', { params }),
  getMonthlyReport: (params) => api.get('/settings/reports/monthly', { params }),
  getEngineers: () => api.get('/settings/engineers'),
};

export default api;
