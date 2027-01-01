import api from './api';

const PAGE_SIZE = 2000; // backend _LIMIT_MAX ile aynı

export const placeService = {
  list: (params) => api.get('/places', { params }),

  // Filtreye uyan TÜM mekanları getirir; gerekirse sayfa sayfa dolaşır.
  listAll: async (params) => {
    const places = [];
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data } = await api.get('/places', {
        params: { ...params, limit: PAGE_SIZE, offset },
      });
      places.push(...data.items);
      if (!data.meta?.has_more) return places;
    }
  },

  detail: (id) => api.get(`/places/${id}`),
  getReviews: (id) => api.get(`/places/${id}/reviews`),
  addReview: (id, data) => api.post(`/places/${id}/reviews`, data),
  deleteReview: (placeId, reviewId) =>
    api.delete(`/places/${placeId}/reviews/${reviewId}`),
  deletePhoto: (photoId) => api.delete(`/photos/${photoId}`),

  // Mekanın foto galerisi (eksikti — galeri bu yüzden hiç görünmüyordu)
  getPhotos: (id) => api.get(`/places/${id}/photos`),

  // Fotoğraf Yükleme Servisi
  uploadPhoto: (formData) => api.post('/photos', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
};
