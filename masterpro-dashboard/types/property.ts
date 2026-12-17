import type { SaleSummary } from "@/lib/api";

/** Enum properti (docs/API.md §4.8). */
export type ListingType = "sale" | "rent";
export type MarketType = "primary" | "secondary";
export type PropertyStatus = "draft" | "active" | "sold" | "rented" | "inactive";
export type RentPeriod = "monthly" | "yearly";

export interface ImageMini {
  url: string;
  width: number;
  height: number;
}

export interface PropertyTakeover {
  original_agent: { id: string; agent_code: string; name: string };
  taken_over_at: string;
  exited_at: string | null;
}

export interface DashboardProperty {
  sale?: SaleSummary | null;
  takeover?: PropertyTakeover | null;
  id: string;
  code: string;
  slug: string;
  title: string;
  listing_type: ListingType;
  market_type: MarketType;
  property_type: PropertyTypeRef;
  price: number;
  rent_period: RentPeriod | null;
  is_price_negotiable: boolean;
  status: PropertyStatus;
  location: {
    district: string | null;
    city: { id: number; slug: string; name: string };
    province: Pick<Province, "id" | "slug" | "name">;
  };
  land_area: number | null;
  building_area: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  cover_image: ImageMini | null;
  image_count: number;
  agent: {
    id: string;
    agent_code: string;
    name: string;
    whatsapp_number: string;
    photo_url?: string | null;
    status?: "active" | "inactive";
  } | null;
  view_count: number;
  whatsapp_click_count: number;
  is_featured: boolean;
  public_url: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Kontak pemilik hanya tersedia pada detail dashboard yang terautentikasi. */
export interface DashboardPropertyDetail extends DashboardProperty {
  description: string;
  address: string | null;
  owner_name: string | null;
  owner_phone: string | null;
}

/** Data referensi (docs/API.md §4.1). */
export interface PropertyTypeRef {
  id: number;
  slug: string;
  name_id: string;
  name_en: string;
}

export interface Province {
  id: number;
  slug: string;
  name: string;
}

export interface City {
  id: number;
  slug: string;
  name: string;
  kind: "kota" | "kabupaten";
  province: Province;
  active_listing_count: number;
}
