import axios from 'axios';

const resolveApiBaseUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return '/api';
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return '/api';
  }
  const clean = trimmed.replace(/\/+$/, '');
  // If the URL does not end with /api (e.g. http://localhost:5000), append /api
  if (!clean.endsWith('/api')) {
    return `${clean}/api`;
  }
  return clean;
};

const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('studyshare_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    if (typeof config.headers.delete === 'function') {
      config.headers.delete('Content-Type');
    } else {
      delete config.headers['Content-Type'];
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('studyshare_token')) {
      localStorage.removeItem('studyshare_token');
    }
    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (typeof error?.response?.data === 'string' && error.response.data.trim()) {
    return error.response.data.trim();
  }
  if (error?.response?.status === 404) {
    return 'The requested service endpoint was not found (404). Please ensure the backend server is running.';
  }
  if (error?.response?.status === 500) {
    return 'Internal server error (500). Please check backend server logs.';
  }
  if (error?.code === 'ERR_NETWORK' || error?.message?.includes('Network Error')) {
    return 'Cannot connect to the StudyShare backend server. Please verify the backend is running and accessible.';
  }
  if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout')) {
    return 'Request timed out. Please check your internet connection or server status.';
  }
  return error?.message || fallback;
};

export const getNoteFileUrl = (noteId, mode = 'preview') => {
  const base = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
  return `${base}/notes/${noteId}/file?mode=${mode}`;
};

export const triggerNoteDownload = async (note) => {
  const response = await api.get(`/notes/${note._id}/file?mode=download`, {
    responseType: 'blob',
  });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeName = (note.fileName || `${note.title}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '_');
  link.setAttribute('download', safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export default api;
