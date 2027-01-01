import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Taslakta yalnızca listeleme ve harita için gereken alanlar saklanır.
const toStop = ({ id, slug, isim, kategori, koordinat }) => ({
  id,
  slug,
  isim,
  kategori,
  koordinat,
});

// Taslak localStorage'da tutulur; sayfa yenilenince duraklar kaybolmaz.
export const useRouteStore = create(
  persist(
    (set) => ({
      routeStops: [], // Seçilen mekanların listesi
      routeName: '',

      setRouteName: (routeName) => set({ routeName }),

      // Mekan ekle (Eğer zaten ekliyse ekleme)
      addStop: (place) => set((state) => {
        if (state.routeStops.some((stop) => stop.id === place.id)) return state;
        return { routeStops: [...state.routeStops, toStop(place)] };
      }),

      // Mekanı rotadan çıkar
      removeStop: (placeId) => set((state) => ({
        routeStops: state.routeStops.filter((stop) => stop.id !== placeId),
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
      clearRoute: () => set({ routeStops: [], routeName: '' }),
    }),
    {
      name: 'kultur-rota-taslak', // localStorage anahtarı
    }
  )
);
