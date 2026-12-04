export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPriceRange(min: number, max: number): string {
  if (!min && !max) return 'Hubungi penjual';
  if (min === max) return formatRupiah(min);
  return `${formatRupiah(min)} – ${formatRupiah(max)}`;
}

// Compute current hour in WIB (Asia/Jakarta, UTC+7)
export function getCurrentWibHour(): number {
  const now = new Date();
  const wibStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: 'numeric',
    hour12: false,
  }).format(now);
  return Number(wibStr);
}

export function isPlaceOpenNow(openHour: number, closeHour: number): boolean {
  const hour = getCurrentWibHour();
  if (closeHour >= openHour) {
    return hour >= openHour && hour < closeHour;
  }
  return hour >= openHour || hour < closeHour;
}

// Haversine distance in kilometers
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function sanitizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}

export function formatWhatsappLink(phone: string, placeName: string): string | null {
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.length < 9) return null;
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const text = encodeURIComponent(`Halo ${placeName}, saya melihat informasinya di SeblakKu Pangkalpinang.`);
  return `https://wa.me/${normalized}?text=${text}`;
}
