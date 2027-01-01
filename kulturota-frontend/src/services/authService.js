import api from './api';

export const authService = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  // password: yalnızca demo modunda (SMTP kapalı) bağlantıyı geri almak için
  resendVerification: (email, password) =>
    api.post('/auth/resend-verification', { email, password }),
  logout: (refreshToken) => api.post('/auth/logout', { refresh_token: refreshToken }),
  getMe: () => api.get('/users/me'),
};