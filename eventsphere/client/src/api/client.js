import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const userId = localStorage.getItem('eventsphere_current_user_id');
  if (userId) {
    config.headers['x-user-id'] = userId;
  }
  return config;
});

export default api;
