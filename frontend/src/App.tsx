import { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { CompareProvider } from './context/CompareContext';
import { Footer } from './components/Footer';
import { Navbar, type AppRoute } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { PlacesListPage } from './pages/PlacesListPage';
import { MapPage } from './pages/MapPage';
import { PlaceDetailPage } from './pages/PlaceDetailPage';
import { BuilderComparePage } from './pages/BuilderComparePage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminLayout } from './pages/AdminLayout';

function parsePathToRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/daftar') return { page: 'list' };
  if (clean === '/peta') return { page: 'map' };
  if (clean === '/racik') return { page: 'builder' };
  if (clean === '/admin/login') return { page: 'admin-login' };
  if (clean === '/admin') return { page: 'admin', tab: 'dashboard' };
  if (clean === '/admin/places') return { page: 'admin', tab: 'places' };
  if (clean === '/admin/menus') return { page: 'admin', tab: 'menus' };
  if (clean === '/admin/photos') return { page: 'admin', tab: 'photos' };
  if (clean === '/admin/database') return { page: 'admin', tab: 'database' };
  if (clean === '/admin/accounts') return { page: 'admin', tab: 'accounts' };
  const detailMatch = clean.match(/^\/tempat\/(\d+)$/);
  if (detailMatch) {
    return { page: 'detail', id: Number(detailMatch[1]) };
  }
  return { page: 'home' };
}

function routeToPath(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'list':
      return '/daftar';
    case 'map':
      return '/peta';
    case 'builder':
      return '/racik';
    case 'detail':
      return `/tempat/${route.id}`;
    case 'admin-login':
      return '/admin/login';
    case 'admin':
      return route.tab === 'dashboard' ? '/admin' : `/admin/${route.tab}`;
  }
}

function AppShell() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parsePathToRoute(window.location.pathname)
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const targetPath = routeToPath(next);
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar route={route} navigate={navigate} />
      <main className="flex-1">
        {route.page === 'home' && <HomePage navigate={navigate} />}
        {route.page === 'list' && <PlacesListPage navigate={navigate} />}
        {route.page === 'map' && <MapPage navigate={navigate} />}
        {route.page === 'detail' && (
          <PlaceDetailPage placeId={route.id} navigate={navigate} />
        )}
        {route.page === 'builder' && <BuilderComparePage navigate={navigate} />}
        {route.page === 'admin-login' && <AdminLoginPage navigate={navigate} />}
        {route.page === 'admin' && (
          <AdminLayout
            tab={route.tab}
            editPlaceId={route.editPlaceId}
            uploadPlaceId={route.uploadPlaceId}
            navigate={navigate}
          />
        )}
      </main>
      <Footer navigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CompareProvider>
        <AppShell />
      </CompareProvider>
    </AuthProvider>
  );
}
