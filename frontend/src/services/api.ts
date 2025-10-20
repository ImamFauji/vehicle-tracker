import axios from 'axios';

// Untuk development dengan Docker, gunakan localhost:5000
// Untuk production, gunakan /api (akan di-proxy oleh nginx)
const getApiBaseUrl = (): string => {
  // Jika di development, akses backend langsung
  return 'http://localhost:5000/api';
};

export const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 10000,
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const authData = localStorage.getItem('auth-storage');
  if (authData) {
    try {
      const authState = JSON.parse(authData);
      if (authState.state.token) {
        config.headers.Authorization = `Bearer ${authState.state.token}`;
      }
    } catch (error) {
      console.error('Error parsing auth data:', error);
    }
  }
  return config;
});

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth-storage');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);