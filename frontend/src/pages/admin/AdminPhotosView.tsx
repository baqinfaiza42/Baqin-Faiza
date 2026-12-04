import { useEffect, useState, type FormEvent } from 'react';
import { Star, Trash2, Upload } from 'lucide-react';
import type { PhotoItem, SeblakPlace } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { SafeImage } from '../../components/SafeImage';

interface AdminPhotosViewProps {
  initialPlaceId?: number;
}

export function AdminPhotosView({ initialPlaceId }: AdminPhotosViewProps) {
  const { authFetch, admin } = useAuth();
  const isAdmin = admin?.role === 'admin';
  const [places, setPlaces] = useState<SeblakPlace[]>([]);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [filterPlaceId, setFilterPlaceId] = useState<string>(
    initialPlaceId ? String(initialPlaceId) : 'all'
  );
  const [loading, setLoading] = useState(true);

  // Upload form
  const [uploadPlaceId, setUploadPlaceId] = useState<number>(initialPlaceId || 1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [photoType, setPhotoType] = useState('place');
  const [isCover, setIsCover] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const photoUrl =
        filterPlaceId === 'all'
          ? '/api/admin/photos'
          : `/api/admin/photos?placeId=${filterPlaceId}`;
      const [pRes, phRes] = await Promise.all([
        authFetch(isAdmin ? '/api/places?includeInactive=true' : '/api/places'),
        authFetch(photoUrl),
      ]);
      const [pData, phData] = await Promise.all([pRes.json(), phRes.json()]);
      setPlaces(pData);
      setPhotos(phData);
      if (initialPlaceId) {
        setUploadPlaceId(initialPlaceId);
      } else if (pData.length > 0 && uploadPlaceId === 1) {
        setUploadPlaceId(pData[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterPlaceId]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Silakan pilih file foto terlebih dahulu.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');

    try {
      const formData = new FormData();
      formData.append('photo', selectedFile);
      formData.append('caption', caption);
      formData.append('photoType', photoType);
      formData.append('isCover', String(isCover));

      const res = await authFetch(`/api/admin/places/${uploadPlaceId}/photos`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah foto.');

      setSelectedFile(null);
      setCaption('');
      setIsCover(false);
      setNotice('Foto dokumentasi berhasil diunggah.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah foto.');
    } finally {
      setUploading(false);
    }
  };

  const handleSetCover = async (photo: PhotoItem) => {
    const res = await authFetch(`/api/admin/photos/${photo.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        caption: photo.caption,
        photoType: photo.photo_type,
        isCover: true,
      }),
    });
    if (res.ok) loadData();
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/admin/photos/${id}`, { method: 'DELETE' });
    if (res.ok) loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F2440]">
          Kelola Foto Dokumentasi
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Unggah foto tempat usaha maupun produk seblak (JPG, PNG, WebP maks. 5 MB) menggunakan
          Multer.
        </p>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-bold text-[#0F2440]">
          Unggah Foto Dokumentasi Baru
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tempat Seblak
            </label>
            <select
              value={uploadPlaceId}
              onChange={(e) => setUploadPlaceId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pilih File Gambar *
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-[#0F2440] hover:file:bg-slate-200 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kategori Foto
            </label>
            <select
              value={photoType}
              onChange={(e) => setPhotoType(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="place">Foto Tempat Usaha</option>
              <option value="menu">Dokumentasi Produk / Menu</option>
              <option value="cover">Foto Sampul Utama</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Keterangan Foto
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Mis. Tampak depan warung / Seblak komplit"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isCover}
              onChange={(e) => setIsCover(e.target.checked)}
            />
            <span>Jadikan Foto Sampul Utama tempat usaha ini</span>
          </label>

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-500 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{uploading ? 'Mengunggah...' : 'Unggah Foto'}</span>
          </button>
        </div>

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}
        {notice && <p className="text-xs font-medium text-emerald-700">{notice}</p>}
      </form>

      {/* Filter & Photo Grid */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#0F2440] tabular-nums">
          Galeri Tersimpan ({photos.length} foto)
        </p>
        <select
          value={filterPlaceId}
          onChange={(e) => setFilterPlaceId(e.target.value)}
          className="sm:w-72 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="all">Semua Tempat Usaha</option>
          {places.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-48 rounded-xl bg-slate-100 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-slate-100">
                <SafeImage
                  src={photo.image_url}
                  alt={photo.caption || photo.place_name || 'Foto dokumentasi'}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-orange-700">
                    {photo.place_name} · {photo.photo_type}
                  </p>
                  <p className="text-sm font-semibold text-[#0F2440] mt-0.5">
                    {photo.caption || 'Tanpa keterangan'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  {photo.is_cover ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <Star className="w-3.5 h-3.5 fill-emerald-600" />
                      Foto Utama
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetCover(photo)}
                      className="text-xs font-semibold text-[#0F2440] hover:text-orange-600 cursor-pointer"
                    >
                      Jadikan Sampul
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(photo.id)}
                      className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                      title="Hapus foto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
