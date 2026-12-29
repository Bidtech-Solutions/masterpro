// ───── site ─────

/**
 * Identitas & kontak resmi perusahaan (PRD WEB-G-03).
 */
export const site = {
  name: "MasterPro Real Estate",
  /** Nama badan hukum (hak cipta, JSON-LD). */
  legalName: "PT Persada Properti Indonesia",
  /** Alamat aplikasi ini (landing agen + dashboard, subdomain agen; PRD §10.1). */
  url: (process.env.NEXT_PUBLIC_DASHBOARD_URL ?? "http://agen.localhost").replace(/\/$/, ""),
  /** Alamat website publik (katalog). */
  webUrl: (process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost").replace(/\/$/, ""),
  /** Bahasa bawaan website publik; dipakai membentuk tautan katalog (localePrefix "always"). */
  webLocale: "id",
  logo: "/images/masterpro/Maspro-03.png",
  logoWhite: "/images/masterpro/Maspro-08.png",
  logoHorizontal: "/images/masterpro/Maspro-02.png",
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

// ───── navigation ─────

/**
 * Menu sidebar dashboard (DESIGN.md §6.8). Admin melihat komisi, jaringan, pembayaran, invoice, dan laporan
 * per agen lewat tab di detail agen; menu Komisi, Jaringan, dan Invoice hanya untuk agen.
 */
export const dashboardNav = [
  { href: "/home", label: "overview", roles: ["admin", "agent"] },
  { href: "/properties", label: "properties", roles: ["admin", "agent"] },
  { href: "/commissions", label: "commissions", roles: ["agent"] },
  { href: "/network", label: "network", roles: ["agent"] },
  { href: "/invoices", label: "invoices", roles: ["agent"] },
  { href: "/audit", label: "audit", roles: ["admin"] },
  { href: "/agents", label: "agents", roles: ["admin"] },
  { href: "/users", label: "users", roles: ["admin"] },
] as const;

/** Tautan "Tipe Properti" di footer landing → katalog di website publik (sama dengan footer website). */
export const footerPropertyLinks = [
  { label: "footerHouseForSale", query: { listing: "sale", type: "rumah" } },
  { label: "footerApartmentForRent", query: { listing: "rent", type: "apartemen" } },
  { label: "footerShophouse", query: { type: "ruko" } },
  { label: "footerBoardingHouse", query: { type: "kos" } },
  { label: "footerLand", query: { type: "tanah" } },
  { label: "footerNewDevelopment", query: { market: "primary" } },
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

export const serviceProvince = {
  id: 21,
  name: "Kepulauan Riau",
  slug: "kepulauan-riau",
} as const;

export const serviceCity = {
  id: 2171,
  name: "Kota Batam",
  /** Label pendek untuk UI publik. */
  shortName: "Batam",
  slug: "kota-batam",
  /** Titik pusat kota — fallback peta bila listing belum punya koordinat. */
  center: { lat: 1.1201, lng: 104.053 },
  defaultPostalCode: "29461",
  addressPlaceholder: "Contoh: Perumahan Dutamas Blok D No. 18, Batam Centre",
  districts: [
    { value: "Batam Kota", label: "Batam Kota (Batam Centre, Sukajadi)" },
    { value: "Lubuk Baja", label: "Lubuk Baja (Nagoya, Windsor)" },
    { value: "Batu Ampar", label: "Batu Ampar (Harbour Bay, Jodoh)" },
    { value: "Bengkong", label: "Bengkong (Golden Prawn, Harapan Indah)" },
    { value: "Sekupang", label: "Sekupang (Tibang, Tanjung Pinggir)" },
    { value: "Nongsa", label: "Nongsa (Kabil, Resort, Bandara Hang Nadim)" },
    { value: "Batu Aji", label: "Batu Aji (Mitra Raya 2, Tanjung Uncang)" },
    { value: "Sagulung", label: "Sagulung (Tunas Regency, Tembesi)" },
    { value: "Sei Beduk", label: "Sei Beduk (Muka Kuning, Panbil)" },
    { value: "Belakang Padang", label: "Belakang Padang (Pulau Sambu)" },
    { value: "Bulang", label: "Bulang (Pulau Buluh)" },
    { value: "Galang", label: "Galang (Rempang, Sembulang)" },
  ] satisfies DistrictOption[],
} as const;

/** Kecamatan default formulir listing baru. */
export const defaultDistrict = "Batam Kota";

/** Kecamatan yang ditampilkan di kolom "Area Populer" footer (PRD WEB-G-02). */
export const popularDistricts = ["Batam Kota", "Lubuk Baja", "Batu Ampar", "Sekupang", "Nongsa"] as const;

// ───── map ─────

/**
 * Konfigurasi peta satelit (PRD WEB-D-08 & PRP-03).
 * Tile Esri World Imagery tidak memerlukan API key; atribusi wajib ditampilkan.
 */
export const mapConfig = {
  satelliteTiles: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Esri, Maxar, Earthstar Geographics",
  },
  /** Lapisan label jalan & tempat di atas citra satelit. */
  labelTiles: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
  },
  maxZoom: 19,
  /** Zoom halaman detail (titik listing). */
  detailZoom: 17,
  /** Zoom form dashboard sebelum titik dipilih (seluruh kota terlihat). */
  pickerZoom: 12,
  /** Presisi koordinat yang disimpan (~11 cm). */
  coordinateDecimals: 6,
} as const;

// ───── commission ─────

/**
 * Data tampilan skema komisi untuk landing program agen (PRD §7.8, PRD Lampiran A §Landing page, A3).
 *
 * PENTING: ini hanya angka untuk ditampilkan (teks & contoh rumah Rp1 M), BUKAN rumus. Perhitungan komisi
 * sungguhan hanya ada di backend (`internal/modules/commission`, AGENTS.md §2.6); simulator interaktif (B9)
 * memanggil API, bukan menghitung di sini. Angka contoh mengikuti tabel "Rincian per sisi" PRD Lampiran A.
 */
export const commissionRates = {
  /** Komisi kotor dari harga jual (%). */
  gross: 3,
  /** Bagian agen dari sisinya (%). */
  agent: 80,
  /** Bagian agen jika hanya sisi listing / hanya sisi closing, dari komisi kotor (%). */
  listingOfGross: 20,
  closingOfGross: 60,
  /** Referral leader dari komisi kotor sisi member (%). */
  referral: 5,
  /** Sharing profit leader dari akumulasi omset member (%). */
  sharing: 1,
  /** Referral leader setara berapa % dari komisi agen member (teks tampilan, koma desimal Indonesia). */
  referralOfAgentLabel: "6,25",
} as const;

/** Batas akumulasi omset member agar sharing profit leader dapat ditarik (rupiah). */
export const sharingThreshold = 100_000_000;

/** Contoh rumah Rp1 M — hanya untuk tampilan (rupiah utuh). */
export const commissionExample = {
  closing: { side: 22_500_000, agent: 18_000_000 },
  listing: { side: 7_500_000, agent: 6_000_000 },
  /** Listing dan closing oleh agen yang sama. */
  agentBoth: 24_000_000,
  /** Leader dari agen closing pada contoh di atas. */
  leaderReferral: 1_125_000,
  leaderSharing: 180_000,
  /** Referral leader maksimal bila member mengerjakan listing + closing sendiri (1.125.000 + 375.000). */
  leaderReferralMax: 1_500_000,
} as const;

/** Fasilitas dari management fee (kunci = awalan teks di messages namespace "landing"). */
export const facilityKeys = [
  "notary",
  "banking",
  "transaction",
  "license",
  "training",
  "connections",
] as const;

/** Pengaturan input simulator komisi (B9). Batas harga hanya untuk formulir; backend memvalidasi ulang. */
export const simulatorConfig = {
  defaultPrice: 1_000_000_000,
  maxPrice: 1_000_000_000_000,
  /** Rentang slider interaktif cepat (pengunjung tetap dapat mengetik manual hingga maxPrice). */
  sliderMin: 200_000_000,
  sliderMax: 5_000_000_000,
  sliderStep: 50_000_000,
  /** Pilihan nominal cepat (rupiah) agar pengunjung mudah mencoba beberapa skenario harga. */
  pricePresets: [500_000_000, 1_000_000_000, 2_500_000_000] as const,
  /** Jeda sebelum memanggil API saat pengunjung mengetik atau menggeser slider (ms). */
  debounceMs: 260,
} as const;

// ───── properti v1.2 (PRD §7.11, §7.12) ─────

/** Field yang bisa diatur Publik/Privat (kunci sama dengan backend `privacyKeys`). */
export const privacyFieldKeys = [
  "address",
  "district",
  "latitude",
  "longitude",
  "land_area",
  "building_area",
  "bedrooms",
  "bathrooms",
  "maid_bedrooms",
  "floors",
  "floor_level",
  "total_rooms",
  "carports",
  "garages",
  "electricity_va",
  "water_source",
  "certificate",
  "furnishing",
  "facing",
  "year_built",
  "video_url",
  "facilities",
  "developer_name",
  "project_name",
  "product_name",
  "unit_type",
  "unit_variant",
  "leasehold_until",
  "carport_text",
  "booking_fee_text",
  "down_payment_text",
  "promo_text",
  "promo_period",
  "installment_estimate",
  "kpr_banks",
  "payment_scheme",
  "handover_estimate",
  "units_available",
  "building_spec",
  "cluster_facilities",
  "agent_commission_note",
] as const;

export type PrivacyFieldKey = (typeof privacyFieldKeys)[number];

/** Aksi audit yang dikenal untuk filter dan label (PRD §7.12). */
export const auditActions = [
  "property.created",
  "property.updated",
  "property.published",
  "property.visibility_changed",
  "property.availability_changed",
  "property.commission_scheme_changed",
  "property.field_privacy_changed",
  "property.delete",
  "sale.confirmed",
  "payout.recorded",
  "agent.exited",
  "leader.corrected",
  "user.password_reset",
] as const;

export type AuditAction = (typeof auditActions)[number];

/** Batas fasilitas tambahan per listing (PRD PRP-18, sama dengan validasi API). */
export const customFacilityLimits = { maxItems: 20, maxLength: 40 } as const;

/** Skema komisi bawaan sistem untuk tampilan awal form (nilai resmi diambil dari GET /commission/defaults). */
export const propertyTypeIds = {
  rumah: 1,
  apartemen: 2,
  ruko: 3,
  kos: 4,
  tanah: 5,
  soho: 6,
  gudang: 7,
  villa: 8,
} as const;
