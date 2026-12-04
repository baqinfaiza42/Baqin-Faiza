import { useEffect, useState } from 'react';
import { Check, Copy, Flame, GitCompare, Minus, Plus, SlidersHorizontal, Star } from 'lucide-react';
import type { MenuItem, SeblakPlace } from '../types';
import type { AppRoute } from '../components/Navbar';
import { useCompare } from '../context/CompareContext';
import { formatPriceRange, formatRupiah, isPlaceOpenNow } from '../utils/format';

interface BuilderComparePageProps {
  navigate: (next: AppRoute) => void;
}

export function BuilderComparePage({ navigate }: BuilderComparePageProps) {
  const { compareList, toggleCompare, clearCompare } = useCompare();
  const [activeTab, setActiveTab] = useState<'builder' | 'compare'>(
    compareList.length > 0 ? 'compare' : 'builder'
  );
  const [places, setPlaces] = useState<SeblakPlace[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [spiceLevel, setSpiceLevel] = useState(3);
  const [brothStyle, setBrothStyle] = useState('Kuah Nyemek Kencur');
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    fetch('/api/places')
      .then((r) => r.json())
      .then((data: SeblakPlace[]) => {
        setPlaces(data);
        if (data.length > 0) {
          setSelectedPlaceId(data[0].id);
        }
      });
  }, []);

  useEffect(() => {
    if (!selectedPlaceId) return;
    setQuantities({});
    fetch(`/api/places/${selectedPlaceId}/menus`)
      .then((r) => r.json())
      .then((data: MenuItem[]) => setMenus(data));
  }, [selectedPlaceId]);

  const selectedPlace = places.find((p) => p.id === selectedPlaceId) || null;

  const updateQty = (id: number, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const chosenItems = menus.filter((m) => (quantities[m.id] || 0) > 0);
  const totalCost = chosenItems.reduce(
    (sum, item) => sum + item.price * (quantities[item.id] || 0),
    0
  );

  const copyOrderSummary = () => {
    if (!selectedPlace) return;
    const lines = [
      `Rencana Pesanan Seblak — ${selectedPlace.name}`,
      `Kuah: ${brothStyle} | Level Pedas: ${spiceLevel}/5`,
      ...chosenItems.map(
        (item) => `- ${quantities[item.id]}x ${item.name} (${formatRupiah(item.price * quantities[item.id])})`
      ),
      `Estimasi Total: ${formatRupiah(totalCost)}`,
    ];
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-sm font-semibold text-orange-600 mb-1">Fitur Interaktif Konsumen</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F2440]">
            Simulasi Racik & Perbandingan UMKM
          </h1>
          <p className="mt-2 text-base text-slate-600">
            Rencanakan racikan seblak beserta estimasi biaya atau bandingkan beberapa warung di
            Kota Pangkalpinang.
          </p>
        </div>

        {/* Segmented Tab Control */}
        <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('builder')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'builder'
                ? 'bg-white text-[#0F2440] shadow-sm'
                : 'text-slate-600 hover:text-[#0F2440]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>Simulasi Racik</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('compare')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'compare'
                ? 'bg-white text-[#0F2440] shadow-sm'
                : 'text-slate-600 hover:text-[#0F2440]'
            }`}
          >
            <GitCompare className="w-4 h-4" aria-hidden="true" />
            <span>Bandingkan ({compareList.length}/3)</span>
          </button>
        </div>
      </div>

      {activeTab === 'builder' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#0F2440] mb-1.5">
                  1. Pilih Tempat Seblak di Pangkalpinang
                </label>
                <select
                  value={selectedPlaceId || ''}
                  onChange={(e) => setSelectedPlaceId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — Kec. {p.district_name} ({p.category_name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#0F2440] mb-1.5">
                    2. Karakter Kuah
                  </label>
                  <select
                    value={brothStyle}
                    onChange={(e) => setBrothStyle(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="Kuah Nyemek Kencur">Kuah Nyemek Kencur</option>
                    <option value="Kuah Segar Banyak">Kuah Segar Banyak</option>
                    <option value="Kering / Sedikit Kuah">Kering / Sedikit Kuah</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0F2440] mb-1.5">
                    3. Level Kepedasan: Level {spiceLevel}
                  </label>
                  <div className="flex items-center gap-2 pt-1">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSpiceLevel(lvl)}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer ${
                          spiceLevel === lvl
                            ? 'bg-orange-600 text-white border-orange-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        L{lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0F2440]">
                  Pilih Menu & Topping
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">{menus.length} item</span>
              </div>

              <div className="divide-y divide-slate-200">
                {menus.map((m) => {
                  const qty = quantities[m.id] || 0;
                  return (
                    <div key={m.id} className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs text-orange-700 font-medium">{m.menu_type}</p>
                        <p className="font-semibold text-[#0F2440]">{m.name}</p>
                        <p className="text-xs text-slate-500 tabular-nums">{formatRupiah(m.price)}</p>
                      </div>

                      <div className="inline-flex items-center border border-slate-300 rounded-lg bg-slate-50">
                        <button
                          type="button"
                          onClick={() => updateQty(m.id, -1)}
                          className="p-2 text-slate-600 hover:text-[#0F2440] cursor-pointer"
                          aria-label={`Kurangi ${m.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-sm font-semibold tabular-nums text-[#0F2440]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(m.id, 1)}
                          className="p-2 text-slate-600 hover:text-orange-600 cursor-pointer"
                          aria-label={`Tambah ${m.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-5 bg-[#0F2440] text-white rounded-xl p-6 lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/15">
              <div>
                <p className="text-xs text-orange-400 font-semibold">Ringkasan Racikan</p>
                <h2 className="font-display text-xl font-bold mt-0.5">
                  {selectedPlace?.name || 'Pilih Tempat'}
                </h2>
              </div>
              <Flame className="w-6 h-6 text-orange-400" aria-hidden="true" />
            </div>

            <div className="py-4 border-b border-white/15 text-sm space-y-1 text-slate-300">
              <p>Gaya Kuah: <strong className="text-white">{brothStyle}</strong></p>
              <p>Kepedasan: <strong className="text-white">Level {spiceLevel} / 5</strong></p>
            </div>

            <div className="py-4 space-y-2.5 text-sm min-h-[100px]">
              {chosenItems.length === 0 ? (
                <p className="text-slate-300">
                  Pilih minimal 1 menu atau topping di sebelah kiri untuk melihat estimasi biaya.
                </p>
              ) : (
                chosenItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2">
                    <span>
                      {quantities[item.id]}× {item.name}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatRupiah(item.price * (quantities[item.id] || 0))}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="pt-4 border-t border-white/15 flex items-center justify-between">
              <span className="text-sm text-slate-300">Total Estimasi</span>
              <span className="font-display text-3xl font-bold text-orange-400 tabular-nums">
                {formatRupiah(totalCost)}
              </span>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={chosenItems.length === 0}
                onClick={copyOrderSummary}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg cursor-pointer"
              >
                {copiedSummary ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedSummary ? 'Catatan Disalin!' : 'Salin Daftar Pesanan'}</span>
              </button>

              {selectedPlace && (
                <button
                  type="button"
                  onClick={() => navigate({ page: 'detail', id: selectedPlace.id })}
                  className="px-4 py-2.5 text-sm font-semibold bg-white/10 hover:bg-white/15 text-white rounded-lg cursor-pointer"
                >
                  Lihat Lokasi
                </button>
              )}
            </div>
          </aside>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F2440]">
                Pilih Hingga 3 Tempat untuk Dibandingkan
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Klik nama warung di bawah ini untuk menambah atau menghapus dari tabel perbandingan.
              </p>
            </div>
            {compareList.length > 0 && (
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs font-semibold text-orange-700 hover:text-orange-800 cursor-pointer self-start sm:self-center"
              >
                Bersihkan Pilihan
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {places.map((p) => {
              const active = compareList.some((c) => c.id === p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleCompare(p)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F2440] text-white border-[#0F2440]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {p.name}
                </button>
              );
            })}
          </div>

          {compareList.length === 0 ? (
            <div className="p-10 rounded-xl border border-slate-200 bg-white text-center text-sm text-slate-600">
              Pilih minimal 2 tempat seblak di atas untuk membandingkan harga, kategori, fasilitas, dan jam buka.
            </div>
          ) : (
            <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="p-4 font-semibold text-slate-600 w-44">Aspek Perbandingan</th>
                    {compareList.map((p) => (
                      <th key={p.id} className="p-4 font-display text-base font-bold text-[#0F2440]">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Kategori</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-4 text-orange-700 font-medium">
                        {p.category_name}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Wilayah</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-4">
                        Kec. {p.district_name} ({p.subdistrict || 'Pangkalpinang'})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Kisaran Harga</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-4 font-bold text-[#0F2440] tabular-nums">
                        {formatPriceRange(p.price_min, p.price_max)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Jam Operasional</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-4">
                        <p>{p.opening_hours}</p>
                        <p className="text-xs font-semibold text-emerald-700 mt-1">
                          {isPlaceOpenNow(p.open_hour_num, p.close_hour_num)
                            ? 'Sedang Buka (WIB)'
                            : 'Sedang Tutup'}
                        </p>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Jumlah Menu</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-4 tabular-nums">
                        {p.menu_count} varian menu
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Rating Ulasan</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-4 tabular-nums">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Star className="w-4 h-4 text-orange-500 fill-orange-500" />
                          {p.avg_rating ? `${p.avg_rating.toFixed(1)} (${p.review_count} ulasan)` : 'Belum ada ulasan'}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Fasilitas</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-4 text-slate-600">
                        {p.facilities || '-'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Aksi</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-4">
                        <button
                          type="button"
                          onClick={() => navigate({ page: 'detail', id: p.id })}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#0F2440] hover:bg-[#163358] rounded-lg cursor-pointer"
                        >
                          Buka Detail & Menu
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
