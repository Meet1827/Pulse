import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const SERVER_URL = API_BASE;

const api = axios.create({
  baseURL: `${API_BASE}/api`
});

// Attach JWT token automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pulse_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
