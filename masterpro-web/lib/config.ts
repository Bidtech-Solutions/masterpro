// ───── site ─────

/**
 * Identitas & kontak resmi perusahaan (PRD WEB-G-03).
 */
export const site = {
  name: "MasterPro Real Estate",
  /** Nama badan hukum (hak cipta, JSON-LD). */
  legalName: "PT Persada Properti Indonesia",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost",
  /** Alamat aplikasi dashboard & landing agen (subdomain agen, PRD §10.1). */
  dashboardUrl: (process.env.NEXT_PUBLIC_DASHBOARD_URL ?? "http://agen.localhost").replace(/\/$/, ""),
  /** ID pengukuran Google Analytics 4 (G-…); kosong = analytics nonaktif. */
  gaId: process.env.NEXT_PUBLIC_GA_ID ?? "",
  logo: "/images/masterpro/Maspro-03.png",
  logoWhite: "/images/masterpro/Maspro-08.png",
  /** Logo horizontal header (DESIGN.md §1, PRD WEB-G-01). */
  logoHorizontal: "/images/masterpro/Maspro-04.png",
  logoVertical: "/images/masterpro/Maspro-03.png",
  logoVerticalWhite: "/images/masterpro/Maspro-07.png",
  ogImage: "/brand/og-default.jpg",
  contact: {
    address:
      "Kompleks Ruko KBC Tunas Batam Centre A5 No. 3, Kel. Belian, Kec. Batam Kota, Kota Batam, Kepulauan Riau",
    mapsUrl:
      "https://maps.google.com/?q=Kompleks+Ruko+KBC+Tunas+Batam+Centre+A5+No.+3,+Belian,+Batam+Kota,+Batam",
    phone: "+62 812-6602-2918",
    phoneHref: "tel:+6281266022918",
    /** Nomor WhatsApp admin, format 62… tanpa "+" (PRD §7.6); sama dengan nomor telepon usaha. */
    whatsappAdmin: "6281266022918",
    whatsappDisplay: "+62 812-6602-2918",
    /** Email Customer Support. */
    email: "cs@masterpro.co.id",
    careerEmail: "career@masterpro.co.id",
  },
  social: [
    { name: "Instagram", href: "https://www.instagram.com/masterpro.realestate/" },
    { name: "Facebook", href: "https://www.facebook.com/profile.php?id=100090867102770" },
    { name: "TikTok", href: "https://www.tiktok.com/@masterpro.realestate" },
  ],
} as const;

/** Tujuan tombol "Masuk" di website (halaman login dashboard). */
export const dashboardLoginUrl = `${site.dashboardUrl}/login`;

/** Tujuan menu "Dashboard" pada foto profil di header. */
export const dashboardHomeUrl = `${site.dashboardUrl}/home`;

// ───── navigation ─────

/** Path halaman publik (PRD §5.0). Tanpa prefix bahasa. */
export const paths = {
  home: "/",
  properties: "/properti",
  property: (slug: string) => `/properti/${slug}`,
  agents: "/agen",
  agent: (slug: string) => `/agen/${slug}`,
  kpr: "/simulasi-kpr",
} as const;

/** URL katalog dengan query (tanpa tanda tanya bila kosong). */
export function propertiesUrl(query: Record<string, string> = {}): string {
  const qs = new URLSearchParams(query).toString();
  return qs ? `${paths.properties}?${qs}` : paths.properties;
}

/**
 * Menu header (PRD WEB-G-01). `label` = kunci di messages namespace "nav".
 * Item ber-`type` menuju katalog berfilter tipe dan aktif bila filter `type` katalog persis tipe itu.
 */
export const headerNav: readonly { label: "home" | "house" | "apartment" | "warehouse" | "land" | "agents" | "kpr"; href: string; type?: string }[] = [
  { label: "home", href: paths.home },
  { label: "house", href: propertiesUrl({ type: "rumah" }), type: "rumah" },
  { label: "apartment", href: propertiesUrl({ type: "apartemen" }), type: "apartemen" },
  { label: "warehouse", href: propertiesUrl({ type: "gudang" }), type: "gudang" },
  { label: "land", href: propertiesUrl({ type: "tanah" }), type: "tanah" },
  { label: "agents", href: paths.agents },
  { label: "kpr", href: paths.kpr },
];

/** Tautan kolom "Tipe Properti" footer (PRD WEB-G-02). `label` = kunci namespace "footer". */
export const footerPropertyLinks = [
  { label: "houseForSale", query: { listing: "sale", type: "rumah" } },
  { label: "apartmentForRent", query: { listing: "rent", type: "apartemen" } },
  { label: "shophouse", query: { type: "ruko" } },
  { label: "boardingHouse", query: { type: "kos" } },
  { label: "land", query: { type: "tanah" } },
  { label: "newDevelopment", query: { market: "primary" } },
] as const;

// ───── locations ─────

/**
 * Cakupan wilayah MasterPro: khusus Kota Batam, Kepulauan Riau (PRD §4.1).
 * ID & slug mengikuti data referensi DB (migrasi 000002_seed_reference). Website hanya menampilkan
 * listing kota ini dan formulir dashboard mengunci provinsi/kota ke sini.
 */

export interface DistrictOption {
  value: string;
  label: string;
}

export const serviceCity = {
  id: 2171,
  name: "Kota Batam",
  /** Label pendek untuk UI publik. */
  shortName: "Batam",
  slug: "kota-batam",
  defaultPostalCode: "29461",
  addressPlaceholder: "Contoh: Perumahan Dutamas Blok D No. 18, Batam Centre",
  districts: [
    { value: "Batam Kota", label: "Batam Kota (Batam Centre, Sukajadi)" },
    { value: "Lubuk Baja", label: "Lubuk Baja (Nagoya, Windsor)" },
    { value: "Batu Ampar", label: "Batu Ampar (Harbour Bay, Jodoh)" },
    { value: "Bengkong", label: "Bengkong (Golden Prawn, Harapan Indah)" },
    { value: "Sekupang", label: "Sekupang (Tiban, Tanjung Pinggir)" },
    { value: "Nongsa", label: "Nongsa (Kabil, Resort, Bandara Hang Nadim)" },
    { value: "Batu Aji", label: "Batu Aji (Mitra Raya 2, Tanjung Uncang)" },
    { value: "Sagulung", label: "Sagulung (Tunas Regency, Tembesi)" },
    { value: "Sei Beduk", label: "Sei Beduk (Muka Kuning, Panbil)" },
    { value: "Belakang Padang", label: "Belakang Padang (Pulau Sambu)" },
    { value: "Bulang", label: "Bulang (Pulau Buluh)" },
    { value: "Galang", label: "Galang (Rempang, Sembulang)" },
  ] satisfies DistrictOption[],
} as const;

/** Kecamatan yang ditampilkan di kolom "Area Populer" footer (PRD WEB-G-02). */
export const popularDistricts = ["Batam Kota", "Lubuk Baja", "Batu Ampar", "Sekupang", "Nongsa"] as const;

// ───── search ─────

/** Preset pencarian hero Beranda (PRD WEB-H-01, desain Stitch). */
export const priceRanges = [
  { value: "lt500m", label: "< Rp 500 Jt", max: 500_000_000 },
  {
    value: "500m-2b",
    label: "Rp 500 Jt – Rp 2 M",
    min: 500_000_000,
    max: 2_000_000_000,
  },
  {
    value: "2b-5b",
    label: "Rp 2 M – Rp 5 M",
    min: 2_000_000_000,
    max: 5_000_000_000,
  },
  { value: "gt5b", label: "> Rp 5 M", min: 5_000_000_000 },
] as const satisfies ReadonlyArray<{
  value: string;
  label: string;
  min?: number;
  max?: number;
}>;

/** Jumlah item tiap carousel Beranda (WEB-H-02). */
export const homeCarouselSize = 10;

/** Batas harga "terjangkau" untuk carousel Beranda (rupiah, WEB-H-02). */
export const affordablePriceMax = 1_000_000_000;

/**
 * Empat carousel Beranda (PRD WEB-H-02), berurutan. `query` memakai kunci URL website (PRD §5.0),
 * dipakai untuk mengambil data sekaligus tautan *Lihat Semua* ke katalog dengan filter yang sama.
 */
export const homeSections = [
  { key: "latestSale", title: "latestSale", accent: "latestAccent", query: { listing: "sale", sort: "newest" } },
  {
    key: "affordableHouse",
    title: "affordableHouse",
    accent: "affordableAccent",
    query: { listing: "sale", type: "rumah", max_price: String(affordablePriceMax), sort: "price_asc" },
  },
  {
    key: "affordableApartment",
    title: "affordableApartment",
    accent: "affordableAccent",
    query: { listing: "sale", type: "apartemen", max_price: String(affordablePriceMax), sort: "price_asc" },
  },
  { key: "land", title: "landTitle", accent: "landAccent", query: { listing: "sale", type: "tanah", sort: "newest" } },
] as const;

/** Slug profil kantor di halaman Agen (API.md §7.12, PRD WEB-AG-02). */
export const companyAgentSlug = "masterpro";

/** Item per halaman daftar properti di profil agen (PRD WEB-AG-02). */
export const agentListingPageSize = 9;

/** Item per halaman katalog (WEB-P-06). */
export const catalogPageSize = 8;

// ───── partners ─────

/**
 * Mitra bank untuk marquee Beranda (PRD WEB-H-04).
 * [KONFIRMASI KLIEN] File di public/partners/ masih PLACEHOLDER teks — ganti dengan logo resmi dari partner.
 */
export const partners = [
  { name: "BCA", logo: "/partners/bca.svg", width: 106, height: 56 },
  { name: "BTN", logo: "/partners/btn.svg", width: 106, height: 56 },
  { name: "OCBC", logo: "/partners/ocbc.svg", width: 128, height: 56 },
  { name: "Permata Bank", logo: "/partners/permata.svg", width: 282, height: 56 },
  { name: "Panin Bank", logo: "/partners/panin.svg", width: 260, height: 56 },
] as const;

// ───── kpr ─────

/** Default simulasi KPR (PRD §7.7). [KONFIRMASI KLIEN] bunga/DP/tenor. */
export const kprDefaults = {
  downPaymentPercent: 20,
  tenorYears: 15,
  annualInterestPercent: 7.5,
  maxInstallmentToIncome: 0.3,
  /** Harga awal bila listing tidak memiliki harga valid. */
  fallbackPrice: 1_250_000_000,
  minPrice: 10_000_000,
  ranges: {
    downPaymentPercent: { min: 0, max: 90, step: 5 },
    tenorYears: { min: 1, max: 30, step: 1 },
    annualInterestPercent: { min: 1, max: 20, step: 0.25 },
  },
  /** Pilihan tenor (tahun) di kalkulator detail properti (WEB-D-07). */
  tenorOptions: [5, 10, 15, 20, 25, 30],
  /** Harga awal dan pilihan cepat di halaman Simulasi KPR (WEB-K-01). */
  pagePrice: 1_000_000_000,
  maxPrice: 999_000_000_000,
  quickPrices: [500_000_000, 750_000_000, 1_000_000_000, 1_500_000_000, 2_000_000_000],
  /** Jumlah listing yang disarankan setelah dihitung (WEB-K-03). */
  suggestedListings: 3,
} as const;
