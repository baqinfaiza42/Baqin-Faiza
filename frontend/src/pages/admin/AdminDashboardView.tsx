import { useEffect, useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import type { AdminDashboardData } from '../../types';
import { useAuth } from '../../context/AuthContext';

export function AdminDashboardView() {
  const { authFetch } = useAuth();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/dashboard');
      if (!res.ok) throw new Error('Gagal memuat ringkasan dashboard.');
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleDeleteReview = async (id: number) => {
    const res = await authFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
    if (res.ok) {
      loadDashboard();
    }
  };

  if (loading) {
    return <div className="h-64 rounded-xl bg-slate-100 animate-pulse" />;
  }

  if (error || !data) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
        {error || 'Data dashboard tidak tersedia.'}
      </div>
    );
  }

  const maxDistrictCount = Math.max(1, ...data.byDistrict.map((d) => d.count));
  const maxCategoryCount = Math.max(1, ...data.byCategory.map((c) => c.count));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F2440]">Dashboard Ringkasan</h1>
        <p className="text-sm text-slate-600 mt-1">
          Ikhtisar jumlah tempat usaha seblak, sebaran wilayah, menu, foto, dan ulasan pengunjung.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Total Tempat Seblak</p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#0F2440] tabular-nums">
            {data.summary.totalPlaces}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {data.summary.activePlaces} aktif · {data.summary.recommendedPlaces} rekomendasi
          </p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Total Menu Terdaftar</p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#0F2440] tabular-nums">
            {data.summary.totalMenus}
          </p>
          <p className="mt-1 text-xs text-slate-500">Paket & topping satuan</p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Foto Dokumentasi</p>
          <p className="mt-1.5 font-display text-3xl font-bold text-[#0F2440] tabular-nums">
            {data.summary.totalPhotos}
          </p>
          <p className="mt-1 text-xs text-slate-500">Tempat & produk seblak</p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Ulasan & Rating</p>
          <p className="mt-1.5 font-display text-3xl font-bold text-orange-600 tabular-nums">
            {data.summary.avgRating ? data.summary.avgRating.toFixed(1) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {data.summary.totalReviews} ulasan tersimpan
          </p>
        </div>
      </div>

      {/* Breakdown by District & Category */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#0F2440] mb-4">
            Persebaran per Kecamatan
          </h2>
          <div className="space-y-3">
            {data.byDistrict.map((d) => (
              <div key={d.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-700">Kec. {d.name}</span>
                  <span className="text-[#0F2440] font-semibold tabular-nums">{d.count} tempat</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#0F2440] rounded-full"
                    style={{ width: `${(d.count / maxDistrictCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#0F2440] mb-4">
            Distribusi Kategori Seblak
          </h2>
          <div className="space-y-3">
            {data.byCategory.map((c) => (
              <div key={c.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-700">{c.name}</span>
                  <span className="text-orange-700 font-semibold tabular-nums">{c.count} tempat</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-orange-600 rounded-full"
                    style={{ width: `${(c.count / maxCategoryCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Reviews Moderation */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-lg font-bold text-[#0F2440]">
            Ulasan Pengunjung Terbaru
          </h2>
        </div>

        {data.recentReviews.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">Belum ada ulasan dari pengunjung.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {data.recentReviews.map((rev) => (
              <div key={rev.id} className="p-5 flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-[#0F2440]">{rev.reviewer_name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-orange-700 font-medium">{rev.place_name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
                      {rev.rating}/5
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{rev.comment}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteReview(rev.id)}
                  title="Hapus ulasan"
                  className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
