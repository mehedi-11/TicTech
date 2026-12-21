import axios from 'axios';
import { demoAdapter } from './demoAdapter.js';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  ...(IS_DEMO ? { adapter: demoAdapter } : {}),
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('tictech_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('tictech_token');
      window.dispatchEvent(new CustomEvent('tictech:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
