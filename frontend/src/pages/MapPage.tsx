import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, MapPin, Navigation, Plus, Search } from 'lucide-react';
import type { Category, District } from '../types';
import type { AppRoute } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { SeblakMap, type MapPlacePoint } from '../components/SeblakMap';
import { calculateDistanceKm, formatPriceRange, isPlaceOpenNow } from '../utils/format';

interface MapPageProps {
  navigate: (next: AppRoute) => void;
}

export function MapPage({ navigate }: MapPageProps) {
  const { isAuthenticated } = useAuth();
  const [places, setPlaces] = useState<MapPlacePoint[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [districtId, setDistrictId] = useState<string>('all');
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMessage, setGeoMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadMapData() {
      try {
        const [mapRes, catRes, distRes] = await Promise.all([
          fetch('/api/places/map'),
          fetch('/api/categories'),
          fetch('/api/districts'),
        ]);
        const [mapData, catData, distData] = await Promise.all([
          mapRes.json(),
          catRes.json(),
          distRes.json(),
        ]);
        if (!active) return;
        setPlaces(mapData);
        setCategories(catData);
        setDistricts(distData);
        if (mapData.length > 0) {
          setSelectedPlaceId(mapData[0].id);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadMapData();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return places
      .filter((p) => {
        if (q) {
          const text = `${p.name} ${p.address} ${p.district_name} ${p.category_name}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        if (categoryId !== 'all' && String((p as MapPlacePoint & { category_id?: number }).category_id) !== categoryId) {
          return false;
        }
        if (districtId !== 'all' && String((p as MapPlacePoint & { district_id?: number }).district_id) !== districtId) {
          return false;
        }
        return true;
      })
      .map((p) => ({
        ...p,
        distanceKm: userLocation
          ? calculateDistanceKm(userLocation.lat, userLocation.lng, p.latitude, p.longitude)
          : null,
      }))
      .sort((a, b) => {
        if (a.distanceKm !== null && b.distanceKm !== null) {
          return a.distanceKm - b.distanceKm;
        }
        return b.is_recommended - a.is_recommended;
      });
  }, [places, search, categoryId, districtId, userLocation]);

  const locateMe = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Browser tidak mendukung geolokasi.');
      return;
    }
    setGeoMessage('Mencari koordinat Anda...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoMessage('Posisi Anda ditampilkan di peta dengan titik biru.');
      },
      () => {
        setGeoMessage('Tidak dapat mengakses lokasi GPS Anda.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-sm font-semibold text-orange-600 mb-1">Leaflet · OpenStreetMap</p>
          <h1 className="font-display text-3xl font-bold text-[#0F2440]">
            Peta Persebaran Seblak Kota Pangkalpinang
          </h1>
          <p className="mt-1 text-base text-slate-600">
            Klik marker di peta atau pilih daftar UMKM di samping untuk melihat lokasi dan detail menu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={locateMe}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F2440] hover:bg-[#163358] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Navigation className="w-4 h-4 text-orange-400" aria-hidden="true" />
            <span>Tampilkan Lokasi Saya</span>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate(
                isAuthenticated
                  ? { page: 'admin', tab: 'places' }
                  : { page: 'admin-login' }
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah / Edit Lokasi</span>
          </button>
        </div>
      </div>

      {geoMessage && <p className="mb-4 text-sm text-[#0F2440] font-medium">{geoMessage}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Search & Place Picker */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 flex flex-col max-h-[640px]">
          <div className="space-y-3 pb-3 border-b border-slate-200">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari lokasi atau nama warung..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Filter Kecamatan"
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="all">Semua Kecamatan</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    Kec. {d.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter Kategori"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="all">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 overflow-y-auto space-y-2.5 pr-1 flex-1">
            {loading ? (
              <p className="text-sm text-slate-500 py-6 text-center">Memuat koordinat peta...</p>
            ) : filtered.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Tidak ada lokasi seblak yang cocok.
              </p>
            ) : (
              filtered.map((item) => {
                const selected = selectedPlaceId === item.id;
                const open = isPlaceOpenNow(item.open_hour_num, item.close_hour_num);
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-lg border transition-colors ${
                      selected
                        ? 'border-orange-500 bg-orange-50/60'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedPlaceId(item.id)}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="text-orange-700 font-medium">Kec. {item.district_name}</span>
                        <span className="tabular-nums">{open ? 'Buka' : 'Tutup'}</span>
                      </div>
                      <h2 className="mt-0.5 font-display text-base font-bold text-[#0F2440]">
                        {item.name}
                      </h2>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2 flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{item.address}</span>
                      </p>
                    </button>

                    <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0F2440] tabular-nums">
                        {formatPriceRange(item.price_min, item.price_max)}
                        {item.distanceKm !== null ? ` · ${item.distanceKm.toFixed(1)} km` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'detail', id: item.id })}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700 hover:text-orange-800 cursor-pointer"
                      >
                        <span>Detail</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Interactive Leaflet Map */}
        <div className="lg:col-span-8">
          <SeblakMap
            places={filtered}
            selectedPlaceId={selectedPlaceId}
            userLocation={userLocation}
            heightClass="h-[520px] lg:h-[640px]"
            onSelectPlace={(id) => setSelectedPlaceId(id)}
            onOpenDetail={(id) => navigate({ page: 'detail', id })}
          />
        </div>
      </div>
    </div>
  );
}
