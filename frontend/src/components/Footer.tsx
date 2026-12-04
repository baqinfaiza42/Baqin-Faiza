import { Download } from 'lucide-react';
import type { AppRoute } from './Navbar';

interface FooterProps {
  navigate: (next: AppRoute) => void;
}

export function Footer({ navigate }: FooterProps) {
  return (
    <footer className="bg-[#0F2440] text-slate-200 border-t border-[#163358]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white mb-3">
              SeblakKu Pangkalpinang
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Sistem informasi geografis dan direktori kuliner UMKM seblak di Kota Pangkalpinang,
              Provinsi Kepulauan Bangka Belitung. Membantu masyarakat menemukan lokasi, menu,
              harga, dan ulasan terpercaya.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Navigasi Direktori</h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'home' })}
                  className="hover:text-orange-400 transition-colors cursor-pointer"
                >
                  Beranda
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'list' })}
                  className="hover:text-orange-400 transition-colors cursor-pointer"
                >
                  Daftar Tempat Seblak
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'map' })}
                  className="hover:text-orange-400 transition-colors cursor-pointer"
                >
                  Peta Persebaran Lokasi
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'builder' })}
                  className="hover:text-orange-400 transition-colors cursor-pointer"
                >
                  Simulasi Racik & Bandingkan
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Unduh File Proyek & Database</h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Unduh langsung kode sumber aplikasi dan file database SQL siap import ke phpMyAdmin.
            </p>
            <div className="flex flex-col gap-2.5">
              <a
                href="/api/download/source.zip"
                download="seblak-pangkalpinang-source.zip"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-lg transition-colors w-fit"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unduh File Codingan (.zip)</span>
              </a>
              <a
                href="/api/download/phpmyadmin.sql"
                download="db_seblak_pangkalpinang.sql"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0F2440] bg-white hover:bg-slate-100 rounded-lg transition-colors w-fit"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unduh File phpMyAdmin (.sql)</span>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} Sistem Informasi Seblak Kota Pangkalpinang, Kepulauan Bangka Belitung.
          </p>
          <p>Peta interaktif didukung oleh Leaflet & OpenStreetMap.</p>
        </div>
      </div>
    </footer>
  );
}
