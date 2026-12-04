import { useEffect, useMemo, useState } from 'react';
import { GitCompare, Navigation, Plus, Search, X } from 'lucide-react';
import type { Category, District, SeblakPlace } from '../types';
import type { AppRoute } from '../components/Navbar';
import { PlaceCard } from '../components/PlaceCard';
import { calculateDistanceKm, isPlaceOpenNow } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';

interface PlacesListPageProps {
  navigate: (next: AppRoute) => void;
}

type PriceRangeFilter = 'all' | 'under15' | '15to25' | 'over25';

export function PlacesListPage({ navigate }: PlacesListPageProps) {
  const { isAuthenticated } = useAuth();
  const { compareList, clearCompare } = useCompare();
  const [places, setPlaces] = useState<SeblakPlace[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<PriceRangeFilter>('all');
  const [onlyOpenNow, setOnlyOpenNow] = useState(false);
  const [sortBy, setSortBy] = useState<'recommended' | 'rating' | 'price_asc' | 'nearest'>('recommended');

  // Geolocation state for "Terdekat"
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState('');

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [placesRes, catRes, distRes] = await Promise.all([
          fetch('/api/places'),
          fetch('/api/categories'),
          fetch('/api/districts'),
        ]);
        if (!placesRes.ok || !catRes.ok || !distRes.ok) {
          throw new Error('Gagal memuat direktori tempat seblak.');
        }
        const [placesData, catData, distData] = await Promise.all([
          placesRes.json(),
          catRes.json(),
          distRes.json(),
        ]);
        if (!active) return;
        setPlaces(placesData);
        setCategories(catData);
        setDistricts(distData);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Browser tidak mendukung geolokasi.');
      return;
    }
    setGeoStatus('Mengambil titik lokasi Anda...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSortBy('nearest');
        setGeoStatus('Diurutkan berdasarkan jarak terdekat dari lokasi Anda.');
      },
      () => {
        setGeoStatus('Izin lokasi ditolak atau tidak tersedia.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const filteredPlaces = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = places
      .map((place) => ({
        place,
        distanceKm: userLocation
          ? calculateDistanceKm(userLocation.lat, userLocation.lng, place.latitude, place.longitude)
          : null,
      }))
      .filter(({ place }) => {
        if (q) {
          const haystack =
            `${place.name} ${place.address} ${place.subdistrict} ${place.district_name} ${place.category_name}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        if (selectedCategory !== 'all' && String(place.category_id) !== selectedCategory) {
          return false;
        }
        if (selectedDistrict !== 'all' && String(place.district_id) !== selectedDistrict) {
          return false;
        }
        if (priceRange === 'under15' && place.price_min > 15000) return false;
        if (priceRange === '15to25' && (place.price_max < 15000 || place.price_min > 25000)) {
          return false;
        }
        if (priceRange === 'over25' && place.price_max < 25000) return false;
        if (onlyOpenNow && !isPlaceOpenNow(place.open_hour_num, place.close_hour_num)) {
          return false;
        }
        return true;
      });

    list.sort((a, b) => {
      if (sortBy === 'nearest' && a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (sortBy === 'price_asc') {
        return a.place.price_min - b.place.price_min;
      }
      if (sortBy === 'rating') {
        return (b.place.avg_rating || 0) - (a.place.avg_rating || 0);
      }
      return b.place.is_recommended - a.place.is_recommended;
    });

    return list;
  }, [
    places,
    search,
    selectedCategory,
    selectedDistrict,
    priceRange,
    onlyOpenNow,
    sortBy,
    userLocation,
  ]);

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setSelectedDistrict('all');
    setPriceRange('all');
    setOnlyOpenNow(false);
    setSortBy('recommended');
  };

  const hasActiveFilter =
    search !== '' ||
    selectedCategory !== 'all' ||
    selectedDistrict !== 'all' ||
    priceRange !== 'all' ||
    onlyOpenNow;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-sm font-semibold text-orange-600 mb-1">Direktori UMKM</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F2440]">
            Daftar Tempat Penjualan Seblak
          </h1>
          <p className="mt-2 text-base text-slate-600">
            Cari dan saring UMKM seblak di Kota Pangkalpinang berdasarkan kategori, kecamatan, dan
            rentang harga.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleRequestLocation}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0F2440] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Navigation className="w-4 h-4 text-orange-600" aria-hidden="true" />
            <span>Cari Terdekat dari Saya</span>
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

      {geoStatus && (
        <p className="mb-4 text-sm text-[#0F2440] font-medium">{geoStatus}</p>
      )}

      {/* Search & Filter Panel */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 mb-8 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama warung, jalan, kelurahan, atau kecamatan..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter Kategori Seblak"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="all">Semua Kategori Seblak</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter Wilayah Kecamatan"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="all">Semua Kecamatan</option>
              {districts.map((dist) => (
                <option key={dist.id} value={dist.id}>
                  Kec. {dist.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter Rentang Harga"
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value as PriceRangeFilter)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="all">Semua Harga</option>
              <option value="under15">Mulai &le; Rp 15.000</option>
              <option value="15to25">Rp 15.000 – Rp 25.000</option>
              <option value="over25">Hingga &ge; Rp 25.000</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyOpenNow((v) => !v)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                onlyOpenNow
                  ? 'bg-[#0F2440] text-white border-[#0F2440]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              Buka Sekarang (WIB)
            </button>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-orange-700 hover:text-orange-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-500 text-xs">Urutkan:</span>
            <select
              aria-label="Urutkan Daftar"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg"
            >
              <option value="recommended">Rekomendasi Utama</option>
              <option value="rating">Rating Tertinggi</option>
              <option value="price_asc">Harga Termurah</option>
              {userLocation && <option value="nearest">Jarak Terdekat</option>}
            </select>
          </div>
        </div>
      </div>

      {/* Results count */}
      <div className="mb-5 flex items-center justify-between text-sm text-slate-600">
        <p className="tabular-nums">
          Menampilkan <strong className="text-[#0F2440]">{filteredPlaces.length}</strong> tempat
          seblak di Kota Pangkalpinang
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-700 mb-6">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-96 rounded-xl border border-slate-200 bg-slate-50 animate-pulse"
            />
          ))}
        </div>
      ) : filteredPlaces.length === 0 ? (
        <div className="p-12 rounded-xl border border-slate-200 bg-slate-50 text-center">
          <h2 className="font-display text-lg font-bold text-[#0F2440]">
            Tidak ada tempat seblak yang cocok
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Coba ubah kata kunci pencarian atau setel ulang filter wilayah dan harga.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2440] rounded-lg cursor-pointer"
          >
            Tampilkan Semua Tempat
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlaces.map(({ place, distanceKm }) => (
            <PlaceCard
              key={place.id}
              place={place}
              distanceKm={distanceKm}
              onOpenDetail={(id) => navigate({ page: 'detail', id })}
            />
          ))}
        </div>
      )}

      {/* Comparison Sticky Strip when places selected */}
      {compareList.length > 0 && (
        <div className="mt-10 p-4 rounded-xl bg-[#0F2440] text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <GitCompare className="w-5 h-5 text-orange-400 shrink-0" aria-hidden="true" />
            <p className="text-sm">
              <strong className="tabular-nums">{compareList.length}</strong> tempat dipilih untuk
              dibandingkan:{' '}
              <span className="text-slate-300">
                {compareList.map((p) => p.name).join(' · ')}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={clearCompare}
              className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              Bersihkan
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'builder' })}
              className="px-4 py-2 text-xs font-semibold bg-orange-600 hover:bg-orange-500 text-white rounded-lg cursor-pointer"
            >
              Buka Tabel Perbandingan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
