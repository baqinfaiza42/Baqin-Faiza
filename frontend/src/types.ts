export interface AdminUser {
  adminId: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  place_count?: number;
}

export interface District {
  id: number;
  name: string;
  center_lat: number;
  center_lng: number;
  place_count?: number;
}

export interface SeblakPlace {
  id: number;
  category_id: number;
  district_id: number;
  name: string;
  owner_name: string;
  description: string;
  address: string;
  subdistrict: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  open_hour_num: number;
  close_hour_num: number;
  phone_whatsapp: string;
  instagram: string;
  facilities: string;
  spice_levels: string;
  price_min: number;
  price_max: number;
  is_active: number;
  is_recommended: number;
  data_source_note: string;
  created_at: string;
  updated_at: string;
  category_name: string;
  category_slug: string;
  district_name: string;
  cover_image: string | null;
  menu_count: number;
  review_count: number;
  avg_rating: number | null;
}

export interface MenuItem {
  id: number;
  place_id: number;
  place_name?: string;
  name: string;
  menu_type: string;
  price: number;
  description: string;
  is_available: number;
  is_signature: number;
  created_at: string;
}

export interface PhotoItem {
  id: number;
  place_id: number;
  place_name?: string;
  image_url: string;
  caption: string;
  photo_type: string;
  is_cover: number;
  created_at: string;
}

export interface ReviewItem {
  id: number;
  place_id: number;
  place_name?: string;
  reviewer_name: string;
  rating: number;
  spice_rating: number;
  favorite_menu: string;
  comment: string;
  created_at: string;
}

export interface SeblakPlaceDetail extends SeblakPlace {
  menus: MenuItem[];
  photos: PhotoItem[];
  reviews: ReviewItem[];
}

export interface PublicStats {
  placesTotal: number;
  menusTotal: number;
  districtsCovered: number;
  reviewsTotal: number;
}

export interface AdminDashboardData {
  summary: {
    totalPlaces: number;
    activePlaces: number;
    recommendedPlaces: number;
    totalMenus: number;
    totalPhotos: number;
    totalReviews: number;
    avgRating: number | null;
  };
  byDistrict: Array<{ id: number; name: string; count: number }>;
  byCategory: Array<{ id: number; name: string; count: number }>;
  recentReviews: ReviewItem[];
}
