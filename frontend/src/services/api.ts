import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        // Request new access token
        const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refresh_token_str: refreshToken,
        });

        const { access_token, refresh_token } = res.data;
        localStorage.setItem('access_token', access_token);
        localStorage.setItem('refresh_token', refresh_token);

        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Clear storage and redirect to login if refresh fails
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

// ==========================================
// API ENDPOINTS METHODS
// ==========================================

export const authAPI = {
  register: (data: any) => api.post('/auth/register', data).then((res) => res.data),
  login: (data: any) => api.post('/auth/login', data).then((res) => res.data),
  logout: () => api.post('/auth/logout').then((res) => res.data),
  getMe: () => api.get('/auth/me').then((res) => res.data),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }).then((res) => res.data),
  resetPassword: (data: any) => api.post('/auth/reset-password', data).then((res) => res.data),
};

export const threatsAPI = {
  getThreats: (filters: any = {}) => api.get('/threats', { params: filters }).then((res) => res.data),
  getThreatDetail: (id: number) => api.get(`/threats/${id}`).then((res) => res.data),
  reportThreat: (data: any) => api.post('/threats/report', data).then((res) => res.data),
  updateThreat: (id: number, data: any) => api.put(`/threats/${id}`, data).then((res) => res.data),
  deleteThreat: (id: number) => api.delete(`/threats/${id}`).then((res) => res.data),
  voteThreat: (id: number, voteType: 'upvote' | 'downvote') => api.post(`/threats/${id}/vote`, { vote_type: voteType }).then((res) => res.data),
  bookmarkThreat: (id: number) => api.post(`/threats/${id}/bookmark`).then((res) => res.data),
  addComment: (id: number, content: string, parentId?: number) => api.post(`/threats/${id}/comment`, { content, parent_id: parentId }).then((res) => res.data),
  getComments: (id: number) => api.get(`/threats/${id}/comments`).then((res) => res.data),
  flagFalsePositive: (id: number) => api.post(`/threats/${id}/false-positive`).then((res) => res.data),
  searchThreats: (q: string) => api.get(`/threats/search?q=${encodeURIComponent(q)}`).then((res) => res.data),
};

export const verifyAPI = {
  getStatus: (reportId: number) => api.get(`/verify/${reportId}`).then((res) => res.data),
  triggerManual: (reportId: number) => api.post(`/verify/manual/${reportId}`).then((res) => res.data),
};

export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard').then((res) => res.data),
  getTrends: () => api.get('/analytics/trends').then((res) => res.data),
  getTopIndicators: () => api.get('/analytics/top-indicators').then((res) => res.data),
  getApiPerformance: () => api.get('/analytics/api-performance').then((res) => res.data),
  uploadDataset: (formData: FormData) => api.post('/analytics/upload-dataset', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then((res) => res.data),
  getDataset: (id: number) => api.get(`/analytics/dataset/${id}`).then((res) => res.data),
};

export const mlAPI = {
  getMetrics: () => api.get('/ml/metrics').then((res) => res.data),
  predictLive: (indicator: string, type: string) => api.post('/ml/predict', { indicator, type }).then((res) => res.data),
  getFeatureImportance: () => api.get('/ml/feature-importance').then((res) => res.data),
  getConfusionMatrix: () => api.get('/ml/confusion-matrix').then((res) => res.data),
};

export const adminAPI = {
  getQueue: (status?: string) => api.get('/admin/queue', { params: { status } }).then((res) => res.data),
  approve: (id: number) => api.post(`/admin/approve/${id}`).then((res) => res.data),
  reject: (id: number, reason: string) => api.post(`/admin/reject/${id}`, { reason }).then((res) => res.data),
  merge: (id1: number, id2: number) => api.post(`/admin/merge/${id1}/${id2}`).then((res) => res.data),
  overrideSeverity: (id: number, severity: string) => api.put(`/admin/severity/${id}`, { severity }).then((res) => res.data),
  getUsers: (filters: any = {}) => api.get('/admin/users', { params: filters }).then((res) => res.data),
  changeUserRole: (id: number, role: string) => api.put(`/admin/users/${id}/role`, { role }).then((res) => res.data),
  getAuditLogs: (params: any = {}) => api.get('/admin/audit-logs', { params }).then((res) => res.data),
  getApiUsage: () => api.get('/admin/api-usage').then((res) => res.data),
};

export const notificationsAPI = {
  getNotifications: () => api.get('/notifications/').then((res) => res.data),
  markRead: (id: number) => api.put(`/notifications/${id}/read`).then((res) => res.data),
  markAllRead: () => api.put('/notifications/read-all').then((res) => res.data),
};
