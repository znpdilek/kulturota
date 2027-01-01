import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  // persist: Sayfa yenilense bile (F5) girişin açık kalmasını sağlar
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,

      // tokenData: string (access) veya backend TokenPair objesi olabilir.
      // Refresh token'ı da saklıyoruz ki access (15 dk) dolunca sessizce
      // yenileyebilelim — aksi halde kullanıcı 15 dk'da bir login'e düşer.
      login: (tokenData, userData) => {
        const access =
          typeof tokenData === 'string'
            ? tokenData
            : tokenData?.access_token || tokenData?.accessToken;
        const refresh =
          typeof tokenData === 'object' && tokenData !== null
            ? tokenData?.refresh_token || tokenData?.refreshToken || null
            : null;

        set((state) => ({
          accessToken: access,
          refreshToken: refresh ?? state.refreshToken,
          user: userData || state.user || null,
          isAuthenticated: !!access,
        }));
      },

      // Refresh akışı sonrası yeni token çiftini yaz
      setTokens: ({ access_token, refresh_token }) =>
        set({
          accessToken: access_token,
          refreshToken: refresh_token,
          isAuthenticated: !!access_token,
        }),

      setUser: (userData) => set({ user: userData || null }),

      logout: () => {
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: 'kultur-rota-auth', // localStorage anahtarı
    }
  )
);
