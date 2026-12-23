import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  timeout: 10000,
});

// Her isteğe erişim token'ını ekler
api.interceptors.request.use((config) => {
  const state = useAuthStore.getState();
  const token = state.token || state.accessToken; 
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Yanıt geldiğinde hata yönetimi
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    // Token geçersizse (401) oturumu kapatıp giriş sayfasına yönlendir
    if (err.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/giris';
    }
    return Promise.reject(err);
  }
);

export default api;