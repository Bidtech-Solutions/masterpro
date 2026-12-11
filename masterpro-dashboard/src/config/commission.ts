/**
 * Data tampilan skema komisi untuk landing program agen (PRD §7.8, PRD-AGEN §Landing page, A3).
 *
 * PENTING: ini hanya angka untuk ditampilkan (teks & contoh rumah Rp1 M), BUKAN rumus. Perhitungan komisi
 * sungguhan hanya ada di backend (`internal/modules/commission`, AGENTS.md §2.6); simulator interaktif (B9)
 * memanggil API, bukan menghitung di sini. Angka contoh mengikuti tabel "Rincian per sisi" PRD-AGEN.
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
  /** Jeda sebelum memanggil API saat pengunjung mengetik (ms). */
  debounceMs: 300,
} as const;
