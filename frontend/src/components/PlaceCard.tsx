import { ArrowRight, GitCompare, MapPin, Star } from 'lucide-react';
import type { SeblakPlace } from '../types';
import { formatPriceRange, isPlaceOpenNow } from '../utils/format';
import { SafeImage } from './SafeImage';
import { useCompare } from '../context/CompareContext';

interface PlaceCardProps {
  place: SeblakPlace;
  distanceKm?: number | null;
  onOpenDetail: (id: number) => void;
}

export function PlaceCard({ place, distanceKm, onOpenDetail }: PlaceCardProps) {
  const { toggleCompare, isInCompare } = useCompare();
  const openNow = isPlaceOpenNow(place.open_hour_num, place.close_hour_num);
  const compared = isInCompare(place.id);

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-slate-300">
      <button
        type="button"
        onClick={() => onOpenDetail(place.id)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-orange-600"
      >
        <SafeImage
          src={place.cover_image}
          alt={place.name}
          fallbackTitle={place.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs font-medium text-white">
          <span>{place.is_recommended ? 'Rekomendasi Pilihan' : place.category_name}</span>
          <span className="tabular-nums">
            {openNow ? 'Buka Sekarang' : 'Tutup'}
          </span>
        </div>
      </button>

      <div className="p-5 flex-1 flex flex-col">
        {/* Zero-pill unboxed metadata with typographic separators */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 mb-2">
          <span className="text-orange-700">{place.category_name}</span>
          <span aria-hidden="true">·</span>
          <span>Kec. {place.district_name}</span>
          {distanceKm !== undefined && distanceKm !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#0F2440]">
                {distanceKm.toFixed(1)} km
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(place.id)}
          className="text-left cursor-pointer"
        >
          <h3 className="font-display text-lg font-bold text-[#0F2440] group-hover:text-orange-600 transition-colors line-clamp-1">
            {place.name}
          </h3>
        </button>

        <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2 flex items-start gap-1.5">
          <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{place.address}</span>
        </p>

        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Kisaran Harga</p>
            <p className="text-sm font-bold text-[#0F2440] tabular-nums">
              {formatPriceRange(place.price_min, place.price_max)}
            </p>
          </div>

          <div className="text-right">
            <div className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F2440] tabular-nums">
              <Star className="w-4 h-4 text-orange-500 fill-orange-500" aria-hidden="true" />
              <span>{place.avg_rating ? place.avg_rating.toFixed(1) : 'Baru'}</span>
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              {place.review_count > 0 ? `${place.review_count} ulasan` : `${place.menu_count} menu`}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenDetail(place.id)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F2440] hover:bg-[#163358] rounded-lg transition-colors cursor-pointer"
          >
            <span>Lihat Detail</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(place)}
            title={compared ? 'Hapus dari perbandingan' : 'Tambahkan ke perbandingan'}
            className={`inline-flex items-center justify-center px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              compared
                ? 'bg-orange-50 border-orange-500 text-orange-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <GitCompare className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
