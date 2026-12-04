import { useEffect, useState } from 'react';
import { Database, Download, Table } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface TablePreviewResponse {
  tables: Array<{ name: string; count: number }>;
  selectedTable: string;
  columns: string[];
  rows: Array<Record<string, unknown>>;
}

export function AdminDatabaseView() {
  const { authFetch } = useAuth();
  const [selectedTable, setSelectedTable] = useState('seblak_places');
  const [data, setData] = useState<TablePreviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingSql, setDownloadingSql] = useState(false);
  const [error, setError] = useState('');

  const loadTable = async (tableName: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch(`/api/admin/db-tables?table=${encodeURIComponent(tableName)}`);
      if (!res.ok) throw new Error('Gagal memuat data tabel database.');
      const json: TablePreviewResponse = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat tabel.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTable(selectedTable);
  }, [selectedTable]);

  const handleDownloadSql = async () => {
    setDownloadingSql(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/export-sql');
      if (!res.ok) throw new Error('Gagal mengekspor file .sql.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'db_seblak_pangkalpinang.sql';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengekspor file SQL.');
    } finally {
      setDownloadingSql(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F2440]">
            Database & Export phpMyAdmin (.sql)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Periksa isi tabel database langsung atau unduh file <code>.sql</code> lengkap untuk
            di-import ke phpMyAdmin (XAMPP / Laragon).
          </p>
        </div>

        <button
          type="button"
          disabled={downloadingSql}
          onClick={handleDownloadSql}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-500 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap shrink-0 self-start"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{downloadingSql ? 'Membuat .sql...' : 'Unduh File .sql (phpMyAdmin)'}</span>
        </button>
      </div>

      {/* Cara Akses phpMyAdmin */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F2440]">
          <Database className="w-4 h-4 text-orange-600" aria-hidden="true" />
          <h2>Cara Menggunakan & Mengakses phpMyAdmin di Komputer Lokal</h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Di pratinjau web ini, database berjalan otomatis memakai SQLite bawaan Node.js sehingga
          tidak ada layanan Apache/PHP phpMyAdmin di server pratinjau. Untuk membuka database
          lewat <strong>phpMyAdmin</strong> di komputer Anda:
        </p>
        <ol className="list-decimal list-inside text-sm text-slate-700 space-y-1.5">
          <li>
            Klik tombol <strong>Unduh File .sql (phpMyAdmin)</strong> di kanan atas untuk
            menyimpan struktur tabel beserta seluruh data seblak terbaru.
          </li>
          <li>
            Buka aplikasi <strong>XAMPP</strong> atau <strong>Laragon</strong> di komputer Anda,
            lalu jalankan modul <strong>Apache</strong> dan <strong>MySQL</strong>.
          </li>
          <li>
            Buka browser dan kunjungi{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">
              http://localhost/phpmyadmin
            </code>
            .
          </li>
          <li>
            Pilih tab <strong>Import</strong>, pilih file{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">
              db_seblak_pangkalpinang.sql
            </code>
            , lalu klik <strong>Go / Kirim</strong>. Seluruh tabel dan data otomatis masuk ke
            phpMyAdmin.
          </li>
        </ol>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table Selector & Live Inspector */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 mr-2">
            <Table className="w-4 h-4 text-[#0F2440]" aria-hidden="true" />
            Pilih Tabel:
          </span>
          {(data?.tables || [
            { name: 'seblak_places', count: 0 },
            { name: 'menus', count: 0 },
            { name: 'categories', count: 0 },
            { name: 'districts', count: 0 },
            { name: 'photos', count: 0 },
            { name: 'reviews', count: 0 },
          ]).map((t) => (
            <button
              key={t.name}
              type="button"
              onClick={() => setSelectedTable(t.name)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer tabular-nums ${
                selectedTable === t.name
                  ? 'bg-[#0F2440] text-white border-[#0F2440]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {t.name} ({t.count})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat isi tabel...</div>
        ) : !data || data.rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Tabel <strong>{selectedTable}</strong> belum memiliki data.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                  {data.columns.map((col) => (
                    <th key={col} className="py-2.5 px-3 font-mono whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    {data.columns.map((col) => {
                      const val = row[col];
                      const display =
                        val === null || val === undefined
                          ? 'NULL'
                          : String(val).length > 80
                          ? `${String(val).slice(0, 80)}…`
                          : String(val);
                      return (
                        <td
                          key={col}
                          className="py-2.5 px-3 text-slate-700 whitespace-nowrap max-w-[260px] truncate tabular-nums"
                          title={val !== null && val !== undefined ? String(val) : 'NULL'}
                        >
                          {display}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
