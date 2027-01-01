import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import Navbar from './components/layout/Navbar';
import AuthGuard from './components/layout/AuthGuard';
import ErrorBoundary from './components/layout/ErrorBoundary';
import ExplorePage from './pages/explore/ExplorePage';
import RouteBuilderPage from './pages/route/RouteBuilderPage';
import { useAuthStore } from './store/authStore';
import MyRoutesPage from './pages/route/MyRoutesPage';
import RouteDetailPage from './pages/route/RouteDetailPage';
import PublicRoutesPage from './pages/route/PublicRoutesPage';
import FavoritesPage from './pages/explore/FavoritesPage';
import PlaceDetailPage from './pages/explore/PlaceDetailPage';
import HomePage from './pages/HomePage';
import PrivacyPage from './pages/PrivacyPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Toaster position="top-right" />
        <div className="flex flex-col min-h-screen">
          <Navbar />
          <main className="flex-grow">
            <ErrorBoundary>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/kesfet" element={<ExplorePage />} />
                {/* Mekan detayı, rota keşfi ve paylaşılan rota detayları
                    halka açık; etkileşim (yorum/beğeni) giriş gerektirir. */}
                <Route path="/mekanlar/:id" element={<PlaceDetailPage />} />
                <Route path="/rotalar" element={<PublicRoutesPage />} />
                <Route path="/rotalar/:id" element={<RouteDetailPage />} />

                <Route path="/giris" element={!isAuthenticated ? <LoginPage /> : <Navigate to="/" />} />
                <Route path="/kayit" element={!isAuthenticated ? <RegisterPage /> : <Navigate to="/" />} />
                <Route path="/dogrula" element={<VerifyEmailPage />} />
                <Route path="/kvkk" element={<PrivacyPage />} />

                <Route element={<AuthGuard />}>
                  <Route path="/rota-olustur" element={<RouteBuilderPage />} />
                  <Route path="/rotalarim" element={<MyRoutesPage />} />
                  <Route path="/favorilerim" element={<FavoritesPage />} />
                </Route>

                {/* Eşleşmeyen URL'lerde beyaz ekran yerine ana sayfa */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ErrorBoundary>
          </main>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
