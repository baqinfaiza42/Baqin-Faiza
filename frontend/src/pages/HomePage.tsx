import { useEffect, useState } from 'react';
import { ArrowRight, Compass, GitCompare, MapPin, SlidersHorizontal, Star } from 'lucide-react';
import type { PublicStats, SeblakPlace } from '../types';
import type { AppRoute } from '../components/Navbar';
import { PlaceCard } from '../components/PlaceCard';
import { SeblakMap, type MapPlacePoint } from '../components/SeblakMap';
import { SafeImage } from '../components/SafeImage';

interface HomePageProps {
  navigate: (next: AppRoute) => void;
}

export function HomePage({ navigate }: HomePageProps) {
  const [stats, setStats] = useState<PublicStats>({
    placesTotal: 0,
    menusTotal: 0,
    districtsCovered: 0,
    reviewsTotal: 0,
  });
  const [recommended, setRecommended] = useState<SeblakPlace[]>([]);
  const [mapPlaces, setMapPlaces] = useState<MapPlacePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        const [statsRes, recRes, mapRes] = await Promise.all([
          fetch('/api/stats'),
          fetch('/api/places?recommended=true'),
          fetch('/api/places/map'),
        ]);
        if (!statsRes.ok || !recRes.ok || !mapRes.ok) {
          throw new Error('Gagal memuat data halaman utama.');
        }
        const [statsData, recData, mapData] = await Promise.all([
          statsRes.json(),
          recRes.json(),
          mapRes.json(),
        ]);
        if (!active) return;
        setStats(statsData);
        setRecommended(recData.slice(0, 3));
        setMapPlaces(mapData);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat data.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Split Section — Navy primary surface + white editorial contrast + orange CTA */}
      <section className="bg-[#0F2440] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-medium text-orange-400 mb-3">
                Kota Pangkalpinang · Provinsi Kepulauan Bangka Belitung
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12] text-balance">
                Sistem Informasi Persebaran Kuliner Seblak Kota Pangkalpinang
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                Temukan lokasi UMKM seblak terdekat di seluruh kecamatan Pangkalpinang, lengkap
                dengan daftar menu, harga transparan, jam operasional, fasilitas, dan ulasan
                langsung dari penikmat kuliner lokal.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'map' })}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Compass className="w-5 h-5" aria-hidden="true" />
                  <span>Jelajahi Peta Seblak</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'list' })}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Lihat Semua Tempat</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-xl overflow-hidden border border-white/15">
                <SafeImage
                  src="/src/assets/images/hero_seblak_pangkalpinang_1796303168790.jpg"
                  alt="Hidangan seblak kuah pedas khas kuliner Pangkalpinang"
                  fallbackTitle="Kuliner Seblak Pangkalpinang"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column KPI strip below hero */}
        <div className="border-t border-white/10 bg-[#09172B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-xs font-medium text-slate-400">Tempat Seblak Terdaftar</p>
                <p className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  {loading ? '—' : stats.placesTotal}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Kecamatan Terjangkau</p>
                <p className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  {loading ? '—' : `${stats.districtsCovered} / 7`}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Total Varian Menu</p>
                <p className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  {loading ? '—' : stats.menusTotal}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Ulasan Pengunjung</p>
                <p className="mt-1 font-display text-2xl sm:text-3xl font-bold text-orange-400 tabular-nums">
                  {loading ? '—' : stats.reviewsTotal}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rekomendasi Tempat Seblak */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-semibold text-orange-600 mb-1">Pilihan Populer</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2440]">
              Rekomendasi Tempat Seblak di Pangkalpinang
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'list' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2440] hover:text-orange-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Lihat semua direktori</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-96 rounded-xl border border-slate-200 bg-slate-50 animate-pulse"
              />
            ))}
          </div>
        ) : recommended.length === 0 ? (
          <div className="p-8 rounded-xl border border-slate-200 bg-slate-50 text-center">
            <p className="text-slate-600">Belum ada tempat rekomendasi yang ditampilkan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommended.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                onOpenDetail={(id) => navigate({ page: 'detail', id })}
              />
            ))}
          </div>
        )}
      </section>

      {/* Peta Persebaran Lokasi */}
      <section className="bg-slate-50 border-y border-slate-200 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-sm font-semibold text-orange-600 mb-1">Pemetaan Geografis</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2440]">
                Peta Persebaran Lokasi Penjualan Seblak
              </h2>
              <p className="mt-2 text-base text-slate-600 max-w-2xl">
                Klik penanda lokasi di peta Kota Pangkalpinang untuk melihat ringkasan harga, jam
                operasional, serta akses langsung ke daftar menu tiap UMKM.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'map' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2440] hover:bg-[#163358] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>Buka Peta Layar Penuh</span>
            </button>
          </div>

          <SeblakMap
            places={mapPlaces}
            heightClass="h-[420px] sm:h-[480px]"
            onOpenDetail={(id) => navigate({ page: 'detail', id })}
          />
        </div>
      </section>

      {/* Fitur Interaktif Tambahan: Racik Seblak & Bandingkan UMKM */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-7 rounded-xl border border-slate-200 bg-white flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center mb-4">
                <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#0F2440]">
                Simulasi Racik & Estimasi Harga Seblak
              </h3>
              <p className="mt-2 text-base text-slate-600 leading-relaxed">
                Hitung perkiraan total biaya sebelum berkunjung. Pilih tempat seblak, tentukan
                kombinasi paket atau topping prasmanan, dan atur level pedas favorit Anda.
              </p>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => navigate({ page: 'builder' })}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-lg transition-colors cursor-pointer"
              >
                <span>Coba Simulasi Racik</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-7 rounded-xl border border-slate-200 bg-white flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-lg bg-slate-100 text-[#0F2440] flex items-center justify-center mb-4">
                <GitCompare className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#0F2440]">
                Bandingkan Tempat & Ulasan Konsumen
              </h3>
              <p className="mt-2 text-base text-slate-600 leading-relaxed">
                Bandingkan hingga 3 warung seblak secara berdampingan mulai dari kisaran harga,
                fasilitas dine-in, jam buka, hingga rating kepuasan pengunjung.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => navigate({ page: 'builder' })}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0F2440] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <span>Bandingkan Tempat</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <Star className="w-4 h-4 text-orange-500" aria-hidden="true" />
                Transparansi ulasan terbuka
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
