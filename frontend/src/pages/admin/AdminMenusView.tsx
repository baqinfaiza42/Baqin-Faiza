import { useEffect, useState, type FormEvent } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import type { MenuItem, SeblakPlace } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { formatRupiah } from '../../utils/format';

interface MenuFormState {
  id: number | null;
  placeId: number;
  name: string;
  menuType: string;
  price: number;
  description: string;
  isAvailable: boolean;
  isSignature: boolean;
}

export function AdminMenusView() {
  const { authFetch } = useAuth();
  const [places, setPlaces] = useState<SeblakPlace[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [filterPlaceId, setFilterPlaceId] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState<MenuFormState>({
    id: null,
    placeId: 1,
    name: '',
    menuType: 'Paket Seblak',
    price: 15000,
    description: '',
    isAvailable: true,
    isSignature: false,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const menuUrl =
        filterPlaceId === 'all'
          ? '/api/admin/menus'
          : `/api/admin/menus?placeId=${filterPlaceId}`;
      const [pRes, mRes] = await Promise.all([
        authFetch('/api/places?includeInactive=true'),
        authFetch(menuUrl),
      ]);
      const [pData, mData] = await Promise.all([pRes.json(), mRes.json()]);
      setPlaces(pData);
      setMenus(mData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterPlaceId]);

  const openCreate = () => {
    setError('');
    setForm({
      id: null,
      placeId: filterPlaceId !== 'all' ? Number(filterPlaceId) : places[0]?.id || 1,
      name: '',
      menuType: 'Paket Seblak',
      price: 15000,
      description: '',
      isAvailable: true,
      isSignature: false,
    });
    setModalOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setError('');
    setForm({
      id: item.id,
      placeId: item.place_id,
      name: item.name,
      menuType: item.menu_type,
      price: item.price,
      description: item.description,
      isAvailable: item.is_available === 1,
      isSignature: item.is_signature === 1,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = form.id
        ? `/api/admin/menus/${form.id}`
        : `/api/admin/places/${form.placeId}/menus`;
      const method = form.id ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan menu.');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan menu.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/admin/menus/${id}`, { method: 'DELETE' });
    if (res.ok) loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F2440]">
            Kelola Daftar Menu & Harga
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Perbarui varian seblak, topping prasmanan, serta harga masing-masing tempat usaha.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-lg cursor-pointer whitespace-nowrap shrink-0 self-start"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Menu</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="text-xs font-semibold text-slate-600">
          Saring Berdasarkan Tempat Usaha:
        </label>
        <select
          value={filterPlaceId}
          onChange={(e) => setFilterPlaceId(e.target.value)}
          className="sm:w-80 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="all">Semua Tempat Usaha</option>
          {places.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat daftar menu...</div>
        ) : menus.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada menu yang tercatat untuk filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Nama Menu</th>
                  <th className="py-3 px-4">Tempat Usaha</th>
                  <th className="py-3 px-4">Jenis</th>
                  <th className="py-3 px-4">Harga</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {menus.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0F2440]">{m.name}</p>
                      {m.description && (
                        <p className="text-xs text-slate-500 line-clamp-1">{m.description}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{m.place_name}</td>
                    <td className="py-3 px-4 text-xs font-medium text-orange-700">{m.menu_type}</td>
                    <td className="py-3 px-4 font-bold text-[#0F2440] tabular-nums whitespace-nowrap">
                      {formatRupiah(m.price)}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className={m.is_available ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                        {m.is_available ? 'Tersedia' : 'Habis'}
                      </span>
                      {m.is_signature === 1 && (
                        <span className="text-slate-500"> · Andalan</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(m)}
                        className="p-2 text-slate-600 hover:text-[#0F2440] rounded-lg hover:bg-slate-100 cursor-pointer"
                        title="Edit menu"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m.id)}
                        className="p-2 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer ml-1"
                        title="Hapus menu"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-lg shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F2440]">
                {form.id ? 'Edit Menu' : 'Tambah Menu Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {!form.id && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tempat Usaha *
                  </label>
                  <select
                    value={form.placeId}
                    onChange={(e) => setForm({ ...form, placeId: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {places.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Menu *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Mis. Seblak Ceker Mercon"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Menu
                  </label>
                  <input
                    type="text"
                    value={form.menuType}
                    onChange={(e) => setForm({ ...form, menuType: e.target.value })}
                    placeholder="Paket / Topping / Minuman"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Harga (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Singkat
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                  />
                  <span>Tersedia</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isSignature}
                    onChange={(e) => setForm({ ...form, isSignature: e.target.checked })}
                  />
                  <span>Menu Andalan</span>
                </label>
              </div>

              {error && <p className="text-xs font-medium text-red-600">{error}</p>}

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#0F2440] rounded-lg cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
