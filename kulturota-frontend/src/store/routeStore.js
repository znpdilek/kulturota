import { create } from 'zustand';

export const useRouteStore = create((set) => ({
  routeStops: [], // Seçilen mekanların listesi

  // Mekan ekle (Eğer zaten ekliyse ekleme)
  addStop: (place) => set((state) => {
    if (state.routeStops.some(stop => stop.id === place.id)) return state;
    return { routeStops: [...state.routeStops, place] };
  }),

  // Mekanı rotadan çıkar
  removeStop: (placeId) => set((state) => ({
    routeStops: state.routeStops.filter(stop => stop.id !== placeId)
  })),

  // Sürükle-bırak: durağı bir konumdan diğerine taşı
  moveStop: (fromIndex, toIndex) => set((state) => {
    const stops = [...state.routeStops];
    if (
      fromIndex === toIndex ||
      fromIndex < 0 || fromIndex >= stops.length ||
      toIndex < 0 || toIndex >= stops.length
    ) {
      return state;
    }
    const [moved] = stops.splice(fromIndex, 1);
    stops.splice(toIndex, 0, moved);
    return { routeStops: stops };
  }),

  // Rotayı tamamen temizle
  clearRoute: () => set({ routeStops: [] }),
}));
