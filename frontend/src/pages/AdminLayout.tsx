import { useEffect, useState } from 'react';
import { Camera, Database, Download, LayoutDashboard, LogOut, Store, Users, UtensilsCrossed } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../components/Navbar';
import { AdminDashboardView } from './admin/AdminDashboardView';
import { AdminPlacesView } from './admin/AdminPlacesView';
import { AdminMenusView } from './admin/AdminMenusView';
import { AdminPhotosView } from './admin/AdminPhotosView';
import { AdminDatabaseView } from './admin/AdminDatabaseView';
import { AdminAccountsView } from './admin/AdminAccountsView';

interface AdminLayoutProps {
  tab: 'dashboard' | 'places' | 'menus' | 'photos' | 'database' | 'accounts';
  editPlaceId?: number;
  uploadPlaceId?: number;
  navigate: (next: AppRoute) => void;
}

export function AdminLayout({ tab, editPlaceId, uploadPlaceId, navigate }: AdminLayoutProps) {
  const { isAuthenticated, admin, logout, authFetch } = useAuth();
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const isAdmin = admin?.role === 'admin';

  useEffect(() => {
    if (!isAuthenticated) {
      navigate({ page: 'admin-login' });
      return;
    }
    if (!isAdmin && tab !== 'places' && tab !== 'photos') {
      navigate({ page: 'admin', tab: 'places' });
    }
  }, [isAuthenticated, isAdmin, tab, navigate]);

  if (!isAuthenticated) {
    return null;
  }

  const allNavItems: Array<{
    key: 'dashboard' | 'places' | 'menus' | 'photos' | 'database' | 'accounts';
    label: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
  }> = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, adminOnly: true },
    { key: 'places', label: 'Kelola Tempat Seblak', icon: Store },
    { key: 'menus', label: 'Kelola Menu & Harga', icon: UtensilsCrossed, adminOnly: true },
    { key: 'photos', label: 'Kelola Foto', icon: Camera },
    { key: 'database', label: 'Database & phpMyAdmin', icon: Database, adminOnly: true },
    { key: 'accounts', label: 'Kelola Akun', icon: Users, adminOnly: true },
  ];
  const navItems = allNavItems.filter((item) => isAdmin || !item.adminOnly);

  const handleLogout = () => {
    logout();
    navigate({ page: 'home' });
  };

  const handleDownloadSource = async () => {
    setDownloadingZip(true);
    setDownloadError('');
    try {
      const res = await authFetch('/api/admin/export-source');
      if (!res.ok) {
        throw new Error('Gagal mengunduh file kode.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'seblak-pangkalpinang-source.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Gagal mengunduh kode.');
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Admin Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="pb-3 border-b border-slate-200 px-2">
              <p className="text-xs font-medium text-orange-700">
                {isAdmin ? 'Panel Pengelola' : 'Akun Kontributor'}
              </p>
              <p className="font-display text-base font-bold text-[#0F2440] mt-0.5 truncate">
                {admin?.fullName || admin?.username}
              </p>
              <p className="text-xs text-slate-500 truncate">{admin?.email}</p>
            </div>

            <nav className="space-y-1" aria-label="Menu Admin">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigate({ page: 'admin', tab: item.key })}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0F2440] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-slate-200 space-y-1.5">
              {isAdmin && (
                <>
                  <button
                    type="button"
                    disabled={downloadingZip}
                    onClick={handleDownloadSource}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-[#0F2440] bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0 text-orange-600" aria-hidden="true" />
                    <span className="truncate">
                      {downloadingZip ? 'Menyiapkan ZIP...' : 'Unduh File Codingan (.zip)'}
                    </span>
                  </button>
                  {downloadError && (
                    <p className="text-xs text-red-600 px-2">{downloadError}</p>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          </aside>

          {/* Main Admin Viewport */}
          <main className="lg:col-span-9">
            {isAdmin && tab === 'dashboard' && <AdminDashboardView />}
            {tab === 'places' && <AdminPlacesView initialEditId={editPlaceId} />}
            {isAdmin && tab === 'menus' && <AdminMenusView />}
            {tab === 'photos' && <AdminPhotosView initialPlaceId={uploadPlaceId} />}
            {isAdmin && tab === 'database' && <AdminDatabaseView />}
            {isAdmin && tab === 'accounts' && <AdminAccountsView />}
          </main>
        </div>
      </div>
    </div>
  );
}
