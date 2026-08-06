import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

api.interceptors.request.use((config) => {
  const authRaw = localStorage.getItem('fleetflow_auth');
  if (authRaw) {
    try {
      const parsed = JSON.parse(authRaw);
      const token = parsed.token || parsed.access_token || parsed.data?.access_token;
      if (token && token !== 'undefined') {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.error('Failed to parse fleetflow_auth token from localStorage');
    }
  }
  return config;
});

export default api;
