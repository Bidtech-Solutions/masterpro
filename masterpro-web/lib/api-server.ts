import "server-only";

import { catalogPageSize, homeCarouselSize, serviceCity } from "@/lib/config";
import type { ApiResponse, PaginationMeta } from "@/lib/api";
import type {
  PropertyCard,
  PropertyDetail,
  PropertyType,
  PublicAgentDirectory,
  PublicAgentProfile,
  PublicPropertyQuery,
  PublicSort,
} from "@/types/property";

// ───── server ─────

/**
 * Klien API untuk Server Component / route handler (PRD §9.2, §10.2).
 * Memanggil backend lewat jaringan Docker dengan cache ISR berlabel tag.
 */

export const cacheTags = {
  propertiesList: "properties:list",
  reference: "reference",
  property: (slug: string) => `property:${slug}`,
} as const;

type QueryValue = string | number | boolean | null | undefined;

export interface ServerGetOptions {
  /** Detik; default 60. Gunakan 0 untuk cache: "no-store". */
  revalidate?: number;
  tags?: string[];
  query?: Record<string, QueryValue>;
}

export interface ServerResult<T> {
  data: T;
  meta?: PaginationMeta;
}

const isBuildPhase = () => process.env.NEXT_PHASE === "phase-production-build";

/**
 * GET ke /api/v1{path}.
 * - Saat `next build` (API tidak tersedia) → null; pipeline merevalidasi setelah deploy.
 * - 404 → null.
 * - Error lain → throw, agar ISR mempertahankan halaman terakhir yang berhasil.
 */
export async function serverGet<T>(
  path: string,
  opts: ServerGetOptions = {},
): Promise<ServerResult<T> | null> {
  if (isBuildPhase()) return null;
  const url = new URL(`/api/v1${path}`, "http://mp-backend:8080");
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const res = await fetch(
    url,
    opts.revalidate === 0
      ? {
          headers: { Accept: "application/json" },
          cache: "no-store",
        }
      : {
          headers: { Accept: "application/json" },
          next: { revalidate: opts.revalidate ?? 60, tags: opts.tags },
        },
  );
  if (res.status === 404) return null;
  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (!res.ok || !body || !body.success) {
    throw new Error(`API ${path} gagal: ${res.status} ${body && !body.success ? body.error.code : ""}`);
  }
  return { data: body.data, meta: body.meta };
}

// ───── endpoints ─────

/** Endpoint publik untuk Server Component. Lihat docs/API.md §7. */

/** Data satu carousel Beranda (WEB-H-02) dari kunci query URL website yang sama dengan *Lihat Semua*. */
export async function getHomeSectionProperties(query: Record<string, string>) {
  const res = await serverGet<PropertyCard[]>("/public/properties", {
    revalidate: 0,
    tags: [cacheTags.propertiesList],
    query: { ...webQueryToApi(query), per_page: homeCarouselSize },
  });
  return res?.data ?? [];
}

export async function listPublicProperties(query: PublicPropertyQuery) {
  return serverGet<PropertyCard[]>("/public/properties", {
    revalidate: 0,
    tags: [cacheTags.propertiesList],
    query: { per_page: catalogPageSize, ...query },
  });
}

export async function getPropertyTypes() {
  const res = await serverGet<PropertyType[]>("/public/property-types", {
    revalidate: 300,
    tags: [cacheTags.reference, cacheTags.propertiesList],
  });
  return res?.data ?? [];
}

/** Detail properti (API.md §7.2). */
export async function getPublicProperty(slug: string) {
  const res = await serverGet<PropertyDetail>(`/public/properties/${encodeURIComponent(slug)}`, {
    revalidate: 0,
    tags: [cacheTags.property(slug), cacheTags.propertiesList],
  });
  return res?.data ?? null;
}

/** Properti serupa (API.md §7.3). */
export async function getSimilarProperties(slug: string, limit = 3) {
  const res = await serverGet<PropertyCard[]>(`/public/properties/${encodeURIComponent(slug)}/similar`, {
    revalidate: 0,
    tags: [cacheTags.property(slug), cacheTags.propertiesList],
    query: { limit },
  });
  return res?.data ?? [];
}

/** Direktori agen aktif + jumlah listing tayang (API.md §7.11, PRD WEB-AG-01). */
export async function getPublicAgents(): Promise<PublicAgentDirectory> {
  const res = await serverGet<PublicAgentDirectory>("/public/agents", {
    revalidate: 0,
    tags: [cacheTags.propertiesList],
  });
  return res?.data ?? { company_listing_counts: { total: 0, sale: 0, rent: 0 }, agents: [] };
}

/** Profil agen atau kantor (`masterpro`) (API.md §7.12); null bila tidak ada / agen tidak aktif. */
export async function getPublicAgentProfile(slug: string) {
  const res = await serverGet<PublicAgentProfile>(`/public/agents/${encodeURIComponent(slug)}`, {
    revalidate: 0,
    tags: [cacheTags.propertiesList],
  });
  return res?.data ?? null;
}

const sorts: PublicSort[] = ["newest", "price_asc", "price_desc", "popular", "land_area_desc"];

/** Kunci query URL website (PRD §5.0) → parameter API (API.md §1.1). */
export function webQueryToApi(sp: Record<string, string | string[] | undefined>): PublicPropertyQuery {
  const one = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const num = (k: string) => {
    const v = Number(one(k));
    return Number.isFinite(v) && v >= 0 && one(k) !== undefined && one(k) !== "" ? v : undefined;
  };
  const listing = one("listing");
  const market = one("market");
  const sort = one("sort") as PublicSort | undefined;
  return {
    q: one("q"),
    listing_type: listing === "sale" || listing === "rent" ? listing : undefined,
    market_type: market === "primary" || market === "secondary" ? market : undefined,
    property_type: one("type"),
    // Cakupan wilayah khusus Kota Batam (PRD §4.1): province/city dari URL diabaikan.
    city: serviceCity.slug,
    min_price: num("min_price"),
    max_price: num("max_price"),
    min_land_area: num("min_land_area"),
    max_land_area: num("max_land_area"),
    min_building_area: num("min_building_area"),
    max_building_area: num("max_building_area"),
    bedrooms: num("bedrooms"),
    bathrooms: num("bathrooms"),
    certificate: one("certificate"),
    furnishing: one("furnishing"),
    sort: sort && sorts.includes(sort) ? sort : undefined,
    page: num("page"),
  };
}
