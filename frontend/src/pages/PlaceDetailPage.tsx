import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Camera,
  Clock,
  Copy,
  Edit2,
  ExternalLink,
  Flame,
  Instagram,
  MapPin,
  Minus,
  Phone,
  Plus,
  Star,
  User,
} from 'lucide-react';
import type { SeblakPlaceDetail } from '../types';
import type { AppRoute } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { SafeImage } from '../components/SafeImage';
import { SeblakMap } from '../components/SeblakMap';
import {
  formatPriceRange,
  formatRupiah,
  formatWhatsappLink,
  isPlaceOpenNow,
} from '../utils/format';

interface PlaceDetailPageProps {
  placeId: number;
  navigate: (next: AppRoute) => void;
}

export function PlaceDetailPage({ placeId, navigate }: PlaceDetailPageProps) {
  const { isAuthenticated } = useAuth();
  const [place, setPlace] = useState<SeblakPlaceDetail | null>(null);
  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCoords, setCopiedCoords] = useState(false);

  // Interactive Quick Order Estimator on Menu
  const [cartQty, setCartQty] = useState<Record<number, number>>({});

  // Public Review Form
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [spiceRating, setSpiceRating] = useState(3);
  const [favoriteMenu, setFavoriteMenu] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState('');
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`/api/places/${placeId}`);
        if (!res.ok) {
          throw new Error('Tempat seblak tidak ditemukan.');
        }
        const data: SeblakPlaceDetail = await res.json();
        if (!active) return;
        setPlace(data);
        setActivePhoto(data.photos?.[0]?.image_url || data.cover_image || null);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Gagal memuat detail.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [placeId]);

  const handleCopyCoords = () => {
    if (!place) return;
    navigator.clipboard?.writeText(`${place.latitude}, ${place.longitude}`);
    setCopiedCoords(true);
    setTimeout(() => setCopiedCoords(false), 2000);
  };

  const adjustQty = (menuId: number, delta: number) => {
    setCartQty((prev) => {
      const nextVal = Math.max(0, (prev[menuId] || 0) + delta);
      const copy = { ...prev };
      if (nextVal === 0) {
        delete copy[menuId];
      } else {
        copy[menuId] = nextVal;
      }
      return copy;
    });
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!place) return;
    setSubmittingReview(true);
    setReviewError('');
    setReviewNotice('');

    try {
      const res = await fetch(`/api/places/${place.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewerName,
          rating,
          spiceRating,
          favoriteMenu,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengirim ulasan.');
      }

      setPlace((prev) =>
        prev
          ? {
              ...prev,
              reviews: [data.review, ...prev.reviews],
              review_count: data.summary.review_count,
              avg_rating: data.summary.avg_rating,
            }
          : prev
      );
      setReviewerName('');
      setFavoriteMenu('');
      setComment('');
      setRating(5);
      setSpiceRating(3);
      setReviewNotice('Terima kasih! Ulasan Anda berhasil ditambahkan.');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Gagal menyimpan ulasan.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-96 rounded-xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (error || !place) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F2440]">
          {error || 'Data tidak ditemukan'}
        </h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'list' })}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2440] rounded-lg cursor-pointer"
        >
          Kembali ke Daftar Seblak
        </button>
      </div>
    );
  }

  const openNow = isPlaceOpenNow(place.open_hour_num, place.close_hour_num);
  const waLink = formatWhatsappLink(place.phone_whatsapp, place.name);
  const facilitiesList = place.facilities
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean);

  const estimatedTotal = place.menus.reduce(
    (sum, item) => sum + item.price * (cartQty[item.id] || 0),
    0
  );
  const estimatedCount = Object.values(cartQty).reduce((s, q) => s + q, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={() => navigate({ page: 'list' })}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0F2440] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Daftar Seblak</span>
        </button>

        {isAuthenticated && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                navigate({ page: 'admin', tab: 'places', editPlaceId: place.id })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-lg cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit Lokasi & Data Tempat Ini</span>
            </button>
            <button
              type="button"
              onClick={() =>
                navigate({ page: 'admin', tab: 'photos', uploadPlaceId: place.id })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2440] hover:bg-[#163358] rounded-lg cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
              <span>Tambah Foto</span>
            </button>
          </div>
        )}
      </div>

      {/* Top Split: Photo Gallery + Primary Information */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <SafeImage
              src={activePhoto}
              alt={place.name}
              fallbackTitle={place.name}
              className="w-full h-full object-cover"
            />
          </div>

          {place.photos.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {place.photos.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setActivePhoto(photo.image_url)}
                  className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    activePhoto === photo.image_url
                      ? 'border-orange-600'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={photo.image_url}
                    alt={photo.caption || place.name}
                    fallbackTitle={place.name}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Place Details */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-orange-700 mb-2">
              <span>{place.category_name}</span>
              <span aria-hidden="true">·</span>
              <span>Kec. {place.district_name}</span>
              <span aria-hidden="true">·</span>
              <span className={openNow ? 'text-emerald-700' : 'text-slate-500'}>
                {openNow ? 'Sedang Buka (WIB)' : 'Sedang Tutup'}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2440]">
              {place.name}
            </h1>

            <div className="mt-3 flex items-center gap-4 text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F2440] tabular-nums">
                <Star className="w-4 h-4 text-orange-500 fill-orange-500" aria-hidden="true" />
                {place.avg_rating ? place.avg_rating.toFixed(1) : 'Belum ada rating'}
              </span>
              <span className="text-slate-500 tabular-nums">
                ({place.review_count} ulasan)
              </span>
              <span className="text-slate-300">|</span>
              <span className="font-bold text-orange-600 tabular-nums">
                {formatPriceRange(place.price_min, place.price_max)}
              </span>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {place.description || 'UMKM kuliner seblak di Kota Pangkalpinang.'}
          </p>

          <div className="space-y-3 pt-4 border-t border-slate-200 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#0F2440]">Alamat Lengkap</p>
                <p className="text-slate-600">{place.address}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-orange-600 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#0F2440]">Jam Operasional</p>
                <p className="text-slate-600">{place.opening_hours || 'Belum dicantumkan'}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Flame className="w-4 h-4 text-orange-600 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#0F2440]">Pilihan Level Kepedasan</p>
                <p className="text-slate-600">{place.spice_levels}</p>
              </div>
            </div>

            {place.owner_name && (
              <div className="flex items-start gap-3">
                <User className="w-4 h-4 text-orange-600 shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#0F2440]">Pengelola / Pemilik</p>
                  <p className="text-slate-600">{place.owner_name}</p>
                </div>
              </div>
            )}
          </div>

          {facilitiesList.length > 0 && (
            <div className="pt-4 border-t border-slate-200">
              <p className="text-sm font-semibold text-[#0F2440] mb-1.5">Fasilitas Tersedia</p>
              <p className="text-sm text-slate-600">{facilitiesList.join(' · ')}</p>
            </div>
          )}

          {/* Contact Actions */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap gap-3">
            {waLink ? (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Hubungi WhatsApp</span>
              </a>
            ) : (
              <span className="text-xs text-slate-500">
                Kontak WhatsApp belum ditambahkan pengelola.
              </span>
            )}

            {place.instagram && (
              <a
                href={`https://instagram.com/${place.instagram.replace(/^@/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0F2440] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <Instagram className="w-4 h-4" aria-hidden="true" />
                <span>@{place.instagram.replace(/^@/, '')}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Menu & Harga + Estimasi Biaya */}
      <section className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <h2 className="font-display text-2xl font-bold text-[#0F2440] mb-2">
            Daftar Menu & Harga
          </h2>
          <p className="text-sm text-slate-600 mb-5">
            Klik tombol tambah (+) pada menu untuk menghitung perkiraan total pesanan Anda.
          </p>

          {place.menus.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200 bg-slate-50 text-center text-sm text-slate-600">
              Belum ada daftar menu yang diinput untuk tempat ini.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {place.menus.map((menu) => {
                const qty = cartQty[menu.id] || 0;
                return (
                  <div
                    key={menu.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                        <span className="text-orange-700 font-medium">{menu.menu_type}</span>
                        {menu.is_signature === 1 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#0F2440]">Menu Andalan</span>
                          </>
                        )}
                        {menu.is_available === 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-red-600 font-medium">Habis</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#0F2440]">
                        {menu.name}
                      </h3>
                      {menu.description && (
                        <p className="mt-1 text-sm text-slate-600">{menu.description}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <p className="font-display text-base font-bold text-[#0F2440] tabular-nums">
                        {formatRupiah(menu.price)}
                      </p>

                      {menu.is_available === 1 && (
                        <div className="inline-flex items-center border border-slate-300 rounded-lg bg-slate-50">
                          <button
                            type="button"
                            onClick={() => adjustQty(menu.id, -1)}
                            aria-label={`Kurangi ${menu.name}`}
                            className="p-2 text-slate-600 hover:text-[#0F2440] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-sm font-semibold tabular-nums text-[#0F2440]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustQty(menu.id, 1)}
                            aria-label={`Tambah ${menu.name}`}
                            className="p-2 text-slate-600 hover:text-orange-600 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Estimator Summary */}
        <aside className="lg:col-span-4 bg-[#0F2440] text-white rounded-xl p-6 lg:sticky lg:top-24">
          <h3 className="font-display text-lg font-bold">Estimasi Pesanan Anda</h3>
          <p className="text-xs text-slate-300 mt-1">
            Kalkulasi sementara berdasarkan daftar menu resmi {place.name}.
          </p>

          <div className="mt-5 pt-4 border-t border-white/15 space-y-2.5 text-sm">
            {estimatedCount === 0 ? (
              <p className="text-slate-300">Belum ada item dipilih.</p>
            ) : (
              place.menus
                .filter((m) => (cartQty[m.id] || 0) > 0)
                .map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2">
                    <span className="text-slate-200 truncate">
                      {cartQty[m.id]}× {m.name}
                    </span>
                    <span className="font-semibold tabular-nums shrink-0">
                      {formatRupiah(m.price * (cartQty[m.id] || 0))}
                    </span>
                  </div>
                ))
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between">
            <span className="text-sm text-slate-300">Perkiraan Total</span>
            <span className="font-display text-2xl font-bold text-orange-400 tabular-nums">
              {formatRupiah(estimatedTotal)}
            </span>
          </div>

          {estimatedCount > 0 && (
            <button
              type="button"
              onClick={() => setCartQty({})}
              className="mt-4 w-full py-2 text-xs font-semibold text-slate-200 bg-white/10 hover:bg-white/15 rounded-lg cursor-pointer"
            >
              Reset Estimasi
            </button>
          )}
        </aside>
      </section>

      {/* Lokasi & Koordinat Geografis */}
      <section className="mt-12 pt-10 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F2440]">
              Lokasi & Petunjuk Arah
            </h2>
            <p className="mt-1 text-sm text-slate-600 font-mono tabular-nums">
              Koordinat: {place.latitude.toFixed(6)}, {place.longitude.toFixed(6)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyCoords}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F2440] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copiedCoords ? 'Koordinat Disalin!' : 'Salin Koordinat'}</span>
            </button>

            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-lg"
            >
              <span>Buka Rute Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <SeblakMap
          places={[place]}
          selectedPlaceId={place.id}
          heightClass="h-[360px]"
        />
      </section>

      {/* Ulasan & Rating Konsumen */}
      <section className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <h2 className="font-display text-2xl font-bold text-[#0F2440] mb-2">
            Ulasan Pengunjung ({place.reviews.length})
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            Transparansi kualitas rasa, porsi, dan tingkat kepedasan langsung dari pembeli.
          </p>

          {place.reviews.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200 bg-slate-50 text-center text-sm text-slate-600">
              Belum ada ulasan untuk tempat ini. Jadilah pengunjung pertama yang membagikan ulasan!
            </div>
          ) : (
            <div className="space-y-4">
              {place.reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="p-5 rounded-xl border border-slate-200 bg-white space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-[#0F2440]">{rev.reviewer_name}</h3>
                    <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
                      <span className="inline-flex items-center gap-1 text-orange-600">
                        <Star className="w-3.5 h-3.5 fill-orange-500 text-orange-500" />
                        {rev.rating}/5
                      </span>
                      <span className="text-red-600">Pedas {rev.spice_rating}/5</span>
                    </div>
                  </div>
                  {rev.favorite_menu && (
                    <p className="text-xs text-slate-500">
                      Menu favorit: <span className="font-medium text-slate-700">{rev.favorite_menu}</span>
                    </p>
                  )}
                  <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Form Tulis Ulasan */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-lg font-bold text-[#0F2440] mb-1">
            Tulis Ulasan Anda
          </h3>
          <p className="text-xs text-slate-600 mb-4">
            Tidak perlu login. Bagikan pengalaman Anda makan di {place.name}.
          </p>

          <form onSubmit={handleSubmitReview} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Anda
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Mis. Rina Pangkalpinang"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rating Rasa (1–5)
                </label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value={5}>5 — Sangat Enak</option>
                  <option value={4}>4 — Enak</option>
                  <option value={3}>3 — Cukup</option>
                  <option value={2}>2 — Kurang</option>
                  <option value={1}>1 — Perlu Perbaikan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Skor Pedas (1–5)
                </label>
                <select
                  value={spiceRating}
                  onChange={(e) => setSpiceRating(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value={1}>1 — Ringan</option>
                  <option value={2}>2 — Sedang</option>
                  <option value={3}>3 — Pedas Nikmat</option>
                  <option value={4}>4 — Pedas Mantap</option>
                  <option value={5}>5 — Ekstra Pedas</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Menu Favorit (opsional)
              </label>
              <input
                type="text"
                value={favoriteMenu}
                onChange={(e) => setFavoriteMenu(e.target.value)}
                placeholder="Mis. Paket 6 Topping / Seblak Ceker"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ulasan Anda
              </label>
              <textarea
                required
                minLength={5}
                maxLength={600}
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ceritakan kuah, kematangan kerupuk, harga, atau pelayanan..."
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            {reviewError && <p className="text-xs font-medium text-red-600">{reviewError}</p>}
            {reviewNotice && (
              <p className="text-xs font-medium text-emerald-700">{reviewNotice}</p>
            )}

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F2440] hover:bg-[#163358] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submittingReview ? 'Mengirim Ulasan...' : 'Kirim Ulasan'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
