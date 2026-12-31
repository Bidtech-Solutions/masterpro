/** Enum properti (docs/API.md §4.8). */
export type ListingType = "sale" | "rent";
export type MarketType = "primary" | "secondary";
export type PropertyStatus = "draft" | "active" | "sold" | "rented" | "inactive";
export type RentPeriod = "monthly" | "yearly";
export type PublicSort = "newest" | "price_asc" | "price_desc" | "popular" | "land_area_desc";

export interface ImageMini {
  url: string;
  width: number;
  height: number;
}

/** PropertyCard (docs/API.md §4.3). */
export interface PropertyCard {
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
  location: {
    district: string | null;
    city: { id: number; slug: string; name: string };
    province: Pick<Province, "id" | "slug" | "name">;
  };
  land_area: number | null;
  building_area: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  total_rooms: number | null;
  cover_image: ImageMini | null;
  image_count: number;
  /** Maks. 5 foto untuk carousel kartu, cover dulu (API.md §4.3). */
  images: ImageMini[];
  agent: { agent_code: string; name: string; photo_url: string | null; whatsapp_number: string };
  published_at: string | null;
  /**
   * `rented` ditampilkan sebagai Tersewa (PRD §7.2). `sold` hanya gaya cadangan kartu:
   * API publik tidak pernah mengirim listing terjual.
   */
  availability: "open" | "rented" | "sold";
}

export interface PropertyDetailImage {
  id: string;
  url: string;
  width: number;
  height: number;
  sort_order: number;
  is_cover: boolean;
}

export interface PropertyDetailFacility {
  id: number;
  slug: string;
  name_id: string;
  name_en: string;
  icon: string;
}

export interface PropertyDetailAgent {
  agent_code: string;
  name: string;
  photo_url: string | null;
  whatsapp_number: string;
}

/** PropertyDetail (docs/API.md §4.4). */
/** Data primary developer; hanya field publik yang terisi (PRD §7.11). */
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

export interface PropertyDetail extends Omit<PropertyCard, "agent"> {
  developer: DeveloperInfo | null;
  description: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  maid_bedrooms: number | null;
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
  facilities: PropertyDetailFacility[];
  /** Fasilitas tambahan khusus listing ini (PRD PRP-18). */
  custom_facilities: string[];
  images: PropertyDetailImage[];
  agent: PropertyDetailAgent;
  updated_at: string;
}

/** Query GET /public/properties (docs/API.md §7.1). */
export interface PublicPropertyQuery {
  q?: string;
  listing_type?: ListingType;
  market_type?: MarketType;
  property_type?: string;
  province?: string;
  city?: string;
  min_price?: number;
  max_price?: number;
  min_land_area?: number;
  max_land_area?: number;
  min_building_area?: number;
  max_building_area?: number;
  bedrooms?: number;
  bathrooms?: number;
  certificate?: string;
  furnishing?: string;
  /** Id agen listing atau "company" (API.md §7.1, PRD WEB-AG-02). */
  agent?: string;
  sort?: PublicSort;
  page?: number;
  per_page?: number;
}

/** Jumlah listing tayang agen/kantor (docs/API.md §7.11, §7.12). */
export interface ListingCounts {
  total: number;
  sale: number;
  rent: number;
}

/** Agen di direktori publik (docs/API.md §7.11). */
export interface PublicAgent {
  id: string;
  slug: string;
  name: string;
  photo_url: string | null;
  whatsapp_number: string;
  listing_counts: ListingCounts;
}

/** Respons GET /public/agents (docs/API.md §7.11). */
export interface PublicAgentDirectory {
  company_listing_counts: ListingCounts;
  agents: PublicAgent[];
}

/** DashboardProperty (docs/API.md §4.5). */
export interface DashboardProperty {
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
  };
  view_count: number;
  whatsapp_click_count: number;
  is_featured: boolean;
  public_url: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Data referensi (docs/API.md §4.1). */
export interface PropertyTypeRef {
  id: number;
  slug: string;
  name_id: string;
  name_en: string;
}

export interface PropertyType extends PropertyTypeRef {
  allow_sale: boolean;
  allow_rent: boolean;
  active_listing_count: number;
}

export interface Province {
  id: number;
  slug: string;
  name: string;
}

/** Profil agen / kantor (docs/API.md §7.12). Untuk `company`, id/foto/WhatsApp null (pakai lib/config.ts). */
export interface PublicAgentProfile {
  kind: "agent" | "company";
  id: string | null;
  slug: string;
  name: string;
  photo_url: string | null;
  whatsapp_number: string | null;
  listing_counts: ListingCounts;
}
