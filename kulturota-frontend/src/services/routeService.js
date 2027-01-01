import api from './api';

export const routeService = {
  create: (data) => api.post('/routes', data),
  list: () => api.get('/routes'),
  detail: (id) => api.get(`/routes/${id}`),
  // PATCH semantiği: sadece gönderilen alanlar değişir (örn. { is_public: true })
  update: (id, data) => api.put(`/routes/${id}`, data),
  remove: (id) => api.delete(`/routes/${id}`),
  // Rotaya mekan ekleme servisi
  addStop: (routeId, data) => api.post(`/routes/${routeId}/stops`, data),
  getStops: (routeId) => api.get(`/routes/${routeId}/stops`),
};

export const favoriteService = {
  list: () => api.get('/favorites'),
  add: (placeId) => api.put(`/favorites/${placeId}`),
  remove: (placeId) => api.delete(`/favorites/${placeId}`),
};

// Halka açık rota keşfi + beğeni
export const publicRouteService = {
  list: (params) => api.get('/routes/public', { params }),
};

export const routeLikeService = {
  status: (routeId) => api.get(`/routes/${routeId}/likes`),
  like: (routeId) => api.post(`/routes/${routeId}/likes`),
  unlike: (routeId) => api.delete(`/routes/${routeId}/likes`),
};
