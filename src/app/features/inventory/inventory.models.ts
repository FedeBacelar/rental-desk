export type RentalItemType = 'MOVIE' | 'VIDEOGAME' | string;

export interface RentalItem {
  id: number;
  item_type_id: number;
  item_type_code: RentalItemType | null;
  item_type_name: string | null;
  genre_id: number;
  genre_code: string | null;
  genre_name: string | null;
  title: string;
  description: string | null;
  age_rating: string | null;
  base_daily_price: number;
  late_fee_per_day: number;
  replacement_cost: number;
  is_active: boolean;
  cover_image_url?: string | null;
}

export interface RentalCopy {
  id: number;
  rental_item_id: number;
  item_title: string | null;
  item_type_code: string | null;
  status_id: number;
  status_code: string | null;
  status_name: string | null;
  copy_number: number;
  inventory_code: string;
  is_active: boolean;
}

export interface RentalCopyCreateRequest {
  rental_item_id: number;
  copy_number: number;
  inventory_code: string;
}

export interface CatalogOption {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
}

export interface MovieCreateRequest {
  genre_id: number;
  title: string;
  description: string | null;
  age_rating: string | null;
  base_daily_price: number;
  late_fee_per_day: number;
  replacement_cost: number;
  duration_minutes: number;
  director: string;
  original_language: string;
  cover_image_url?: string | null;
}

export interface VideogameCreateRequest {
  genre_id: number;
  title: string;
  description: string | null;
  age_rating: string | null;
  base_daily_price: number;
  late_fee_per_day: number;
  replacement_cost: number;
  platform_id: number;
  publisher: string;
  multiplayer: boolean;
  cover_image_url?: string | null;
}
