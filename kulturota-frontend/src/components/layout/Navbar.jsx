import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Menu, X } from 'lucide-react';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { useRouteStore } from '../../store/routeStore';

const PUBLIC_LINKS = [
  { to: '/kesfet', label: 'Keşfet' },
  { to: '/rotalar', label: 'Rotalar' },
];
const MEMBER_LINKS = [
  { to: '/rota-olustur', label: 'Rota Oluştur', highlight: true },
  { to: '/rotalarim', label: 'Rotalarım' },
  { to: '/favorilerim', label: 'Favorilerim' },
];

const Navbar = () => {
  const { isAuthenticated, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const links = isAuthenticated ? [...PUBLIC_LINKS, ...MEMBER_LINKS] : PUBLIC_LINKS;
  const closeMenu = () => setIsMenuOpen(false);

  const handleLogout = () => {
    const { refreshToken, logout } = useAuthStore.getState();
    // Sunucudaki oturumu da kapat; istek başarısız olsa bile yerelde çıkılır.
    if (refreshToken) authService.logout(refreshToken).catch(() => {});
    logout();
    // Aynı cihazdaki sonraki kullanıcı önceki kişinin verisini görmesin.
    useRouteStore.getState().clearRoute();
    queryClient.clear();
    closeMenu();
  };

  return (
    <nav className="bg-cream border-b border-stone-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          {/* Logo */}
          <Link
            to="/"
            onClick={closeMenu}
            className="font-display text-2xl text-sienna font-bold tracking-wide"
          >
            KültürRota
          </Link>

          {/* Menü Linkleri (masaüstü) */}
          <div className="hidden md:flex space-x-8">
            {links.map(({ to, label, highlight }) => (
              <Link
                key={to}
                to={to}
                className={`font-ui transition-colors ${
                  highlight
                    ? 'text-sienna font-medium hover:text-amber'
                    : 'text-stone-600 hover:text-sienna'
                }`}
              >
                {label}
              </Link>
            ))}
          </div>

          {/* Giriş / Profil Aksiyonları */}
          <div className="flex items-center gap-3 sm:gap-4">
            {isAuthenticated ? (
              <>
                <span className="hidden sm:inline font-ui text-sm text-stone-800">
                  Merhaba, {user?.username || 'Gezgin'}
                </span>
                <button
                  onClick={handleLogout}
                  className="font-ui text-sm text-rose-rug hover:underline"
                >
                  Çıkış
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/giris"
                  onClick={closeMenu}
                  className="font-ui text-sm font-medium text-stone-600 hover:text-sienna whitespace-nowrap"
                >
                  Giriş Yap
                </Link>
                <Link
                  to="/kayit"
                  onClick={closeMenu}
                  className="font-ui text-sm font-medium bg-sienna text-white px-4 sm:px-5 py-2.5 rounded-organic hover:bg-amber transition-all shadow-card whitespace-nowrap"
                >
                  Kayıt Ol
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-expanded={isMenuOpen}
              aria-controls="mobil-menu"
              aria-label={isMenuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
              className="md:hidden p-2 -mr-2 text-stone-700 hover:text-sienna"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Menü Linkleri (mobil) */}
      {isMenuOpen && (
        <div
          id="mobil-menu"
          className="md:hidden absolute inset-x-0 top-full bg-cream border-b border-stone-200 shadow-card px-4 py-2"
        >
          {links.map(({ to, label, highlight }) => (
            <Link
              key={to}
              to={to}
              onClick={closeMenu}
              className={`block py-3 font-ui border-b border-stone-100 last:border-b-0 ${
                highlight ? 'text-sienna font-medium' : 'text-stone-700'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
