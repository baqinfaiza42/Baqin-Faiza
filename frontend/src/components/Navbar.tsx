import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type AppRoute =
  | { page: 'home' }
  | { page: 'list' }
  | { page: 'map' }
  | { page: 'detail'; id: number }
  | { page: 'builder' }
  | { page: 'admin-login' }
  | {
      page: 'admin';
      tab: 'dashboard' | 'places' | 'menus' | 'photos' | 'database' | 'accounts';
      editPlaceId?: number;
      uploadPlaceId?: number;
    };

interface NavbarProps {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
}

export function Navbar({ route, navigate }: NavbarProps) {
  const { isAuthenticated, admin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdminUser = isAuthenticated && admin?.role === 'admin';
  const authTarget: AppRoute = isAuthenticated
    ? { page: 'admin', tab: isAdminUser ? 'dashboard' : 'places' }
    : { page: 'admin-login' };
  const authLabel = isAdminUser
    ? 'Dashboard Admin'
    : isAuthenticated && admin
      ? 'Kelola Lokasi & Foto'
      : 'Masuk / Daftar';

  const linkClass = (active: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
      active
        ? 'text-[#0F2440] border-orange-600'
        : 'text-slate-600 border-transparent hover:text-[#0F2440] hover:border-slate-300'
    }`;

  const go = (next: AppRoute) => {
    setMobileOpen(false);
    navigate(next);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => go({ page: 'home' })}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F2440] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-600"
        >
          SeblakKu Pangkalpinang
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Navigasi Utama">
          <button
            type="button"
            onClick={() => go({ page: 'home' })}
            className={`${linkClass(route.page === 'home')} cursor-pointer`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'list' })}
            className={`${linkClass(route.page === 'list' || route.page === 'detail')} cursor-pointer`}
          >
            Daftar Seblak
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'map' })}
            className={`${linkClass(route.page === 'map')} cursor-pointer`}
          >
            Peta Seblak
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'builder' })}
            className={`${linkClass(route.page === 'builder')} cursor-pointer`}
          >
            Racik & Bandingkan
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go(authTarget)}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#0F2440] hover:bg-[#163358] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {authLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => go({ page: 'home' })}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50"
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'list' })}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50"
          >
            Daftar Seblak
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'map' })}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50"
          >
            Peta Seblak
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'builder' })}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50"
          >
            Racik & Bandingkan
          </button>
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => go(authTarget)}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#0F2440] rounded-lg"
            >
              {authLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
