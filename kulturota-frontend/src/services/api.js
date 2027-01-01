import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
});

// Her isteğe access token'ı ekle
api.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// --- 401 → refresh token ile sessiz yenileme -------------------------------
// Access token 15 dk'da dolar. Eskiden ilk 401'de direkt logout + sert
// yönlendirme vardı; bu da gezinme sırasında "aniden login'e düşme/beyaz
// ekran" etkisi yaratıyordu. Artık önce refresh denenir, ancak o da
// başarısız olursa oturum kapatılır.
let refreshPromise = null;

const refreshTokens = async () => {
  const { refreshToken } = useAuthStore.getState();
  if (!refreshToken) throw new Error('refresh token yok');

  // Interceptor'lara takılmamak için çıplak axios kullan
  const { data } = await axios.post(
    `${BASE_URL}/auth/refresh`,
    { refresh_token: refreshToken },
    { timeout: 15000 }
  );
  useAuthStore.getState().setTokens(data);
  return data.access_token;
};

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const status = err.response?.status;
    const url = original?.url || '';

    // Auth uçlarının kendisi 401 dönerse (yanlış şifre vb.) dokunma
    const isAuthEndpoint = url.includes('/auth/');

    if (status === 401 && !isAuthEndpoint && !original._retry) {
      original._retry = true;
      try {
        // Aynı anda birden çok istek 401 alırsa tek refresh yap
        refreshPromise = refreshPromise || refreshTokens();
        const newAccess = await refreshPromise;
        refreshPromise = null;

        original.headers.Authorization = `Bearer ${newAccess}`;
        return api(original);
      } catch {
        refreshPromise = null;
        const { isAuthenticated, logout } = useAuthStore.getState();
        if (isAuthenticated) {
          logout();
          // Korunan sayfadaysa login'e götür; public sayfada kalabilsin
          if (window.location.pathname !== '/giris') {
            window.location.href = '/giris';
          }
        }
      }
    }
    return Promise.reject(err);
  }
);

export default api;
