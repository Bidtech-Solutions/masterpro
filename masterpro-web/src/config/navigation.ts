import type { AppPathname } from "@/i18n/routing";

/** Menu header (PRD WEB-G-01). `label` = kunci di messages namespace "nav". Halaman Daftar Agen dihapus dari website (PRD §5.5). */
export const headerNav = [
  { href: "/", label: "home" },
  { href: "/properties", label: "properties" },
] as const satisfies ReadonlyArray<{ href: AppPathname; label: string }>;

/** Tautan kolom "Tipe Properti" footer (PRD WEB-G-02). `label` = kunci namespace "footer". */
export const footerPropertyLinks = [
  { label: "houseForSale", query: { listing: "sale", type: "rumah" } },
  { label: "apartmentForRent", query: { listing: "rent", type: "apartemen" } },
  { label: "shophouse", query: { type: "ruko" } },
  { label: "boardingHouse", query: { type: "kos" } },
  { label: "land", query: { type: "tanah" } },
  { label: "newDevelopment", query: { market: "primary" } },
] as const;
