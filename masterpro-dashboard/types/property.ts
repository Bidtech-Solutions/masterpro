import type { SaleSummary } from "@/lib/api";

/** Enum properti (docs/API.md §4.8). */
export type ListingType = "sale" | "rent";
export type MarketType = "primary" | "secondary";
export type PropertyStatus = "draft" | "active" | "sold" | "rented" | "inactive";
export type RentPeriod = "monthly" | "yearly";
export type Visibility = "public" | "hidden";
export type Availability = "open" | "sold" | "rented" | "inactive";

/** Skema komisi per properti dalam basis point (300 = 3%). */
export interface CommissionScheme {
  gross_bps: number;
  listing_side_bps: number;
  agent_bps: number;
}

/** Data primary developer (PRD §7.11). */
export interface DeveloperInfo {
  developer_name: string | null;
  project_name: string | null;
  product_name: string | null;
  unit_type: string | null;
  unit_variant: string | null;
  leasehold_until: string | null;
  carport_text: string | null;
  booking_fee_text: string | null;
  down_payment_text: string | null;
  promo_text: string | null;
  promo_period: string | null;
  installment_estimate: string | null;
  kpr_banks: string[];
  payment_scheme: string | null;
  handover_estimate: string | null;
  units_available: string | null;
  building_spec: string | null;
  cluster_facilities: string[];
  agent_commission_note: string | null;
}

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
  /** Deprecated, turunan read-only (PRD §7.2). */
  status: PropertyStatus;
  published: boolean;
  visibility: Visibility;
  availability: Availability;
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
  latitude: number | null;
  longitude: number | null;
  maid_bedrooms: number | null;
  total_rooms: number | null;
  /** Fasilitas tambahan khusus listing ini (PRD PRP-18). */
  custom_facilities: string[];
  floors: number | null;
  floor_level: number | null;
  carports: number | null;
  garages: number | null;
  electricity_va: number | null;
  water_source: string | null;
  certificate: string | null;
  furnishing: string | null;
  facing: string | null;
  year_built: number | null;
  video_url: string | null;
  commission_scheme: CommissionScheme | null;
  private_fields: string[];
  developer: DeveloperInfo | null;
  facilities: Facility[];
  images: { id: string; url: string; width: number; height: number; sort_order: number; is_cover: boolean }[];
  updated_at: string;
}

/** Fasilitas properti (docs/API.md §4.1, §7.6). */
export interface Facility {
  id: number;
  slug: string;
  name_id: string;
  name_en: string;
  icon: string;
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
