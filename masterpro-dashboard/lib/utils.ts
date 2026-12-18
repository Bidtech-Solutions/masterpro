import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import { dashboardNav, mapConfig } from "@/lib/config";

/** Ukuran font kustom dari @theme (globals.css) — harus didaftarkan agar tidak dianggap warna oleh tailwind-merge. */
const fontSizes = [
  "display",
  "display-mobile",
  "h1",
  "h2",
  "h3",
  "price-lg",
  "price",
  "body-lg",
  "body",
  "body-sm",
  "caption",
];

const twMerge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: fontSizes }] } },
});

/** Gabungkan class Tailwind tanpa konflik (konvensi shadcn/ui). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const compactDecimal = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

/** Format rupiah lengkap bahasa Indonesia, mis. 18000000 → "Rp 18.000.000". Uang selalu integer (API.md §1). */
export function formatRupiah(value: number): string {
  return `Rp ${rupiah.format(Math.trunc(value))}`;
}

/** Format rupiah ringkas untuk label preset nominal (DESIGN.md §8), mis. 500_000_000 → "Rp 500 jt", 2_500_000_000 → "Rp 2,5 M". */
export function formatCompactRupiah(value: number): string {
  const whole = Math.trunc(value);
  if (Math.abs(whole) >= 1_000_000_000) {
    return `Rp ${compactDecimal.format(whole / 1_000_000_000)} M`;
  }
  if (Math.abs(whole) >= 1_000_000) {
    return `Rp ${compactDecimal.format(whole / 1_000_000)} jt`;
  }
  return formatRupiah(whole);
}

/** Bersihkan input nominal harga menjadi string digit murni maksimal 13 digit (tanpa leading zero). */
export function sanitizePriceDigits(raw: string): string {
  return raw.replace(/\D/g, "").replace(/^0+/, "").slice(0, 13);
}

/**
 * Tautan WhatsApp `https://wa.me/{nomor}?text={pesan}` (PRD §7.6). Nomor format internasional tanpa "+"
 * (mis. 6281234567890); pesan di-encode agar baris baru dan karakter khusus aman.
 */
export function whatsappUrl(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

// ───── maps ─────

export interface Coordinates {
  lat: number;
  lng: number;
}

/** Bulatkan koordinat ke presisi penyimpanan (PRP-03). */
export function roundCoordinate(value: number): number {
  const f = 10 ** mapConfig.coordinateDecimals;
  return Math.round(value * f) / f;
}

function valid(lat: number, lng: number): Coordinates | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat: roundCoordinate(lat), lng: roundCoordinate(lng) };
}

const NUM = String.raw`(-?\d{1,3}(?:\.\d+)?)`;

/**
 * Ambil koordinat dari teks yang ditempel pengguna: pasangan "lat, lng" atau tautan Google Maps
 * (`@lat,lng`, `!3dlat!4dlng`, `?q=` / `query=` / `ll=` / `destination=`).
 * Tautan pendek (maps.app.goo.gl) tidak memuat koordinat sehingga mengembalikan null.
 */
export function parseCoordinates(input: string): Coordinates | null {
  let text = input.trim();
  if (!text) return null;
  try {
    text = decodeURIComponent(text);
  } catch {
    // biarkan apa adanya bila bukan teks ter-encode yang valid
  }

  const patterns = [
    new RegExp(String.raw`!3d${NUM}!4d${NUM}`), // titik pin yang tepat
    new RegExp(String.raw`[?&](?:q|query|ll|destination|center)=${NUM},\s*${NUM}`),
    new RegExp(String.raw`@${NUM},${NUM}`), // pusat tampilan peta
    new RegExp(String.raw`^${NUM}\s*[,;\s]\s*${NUM}$`), // "1.1234, 104.0567"
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return valid(Number(m[1]), Number(m[2]));
  }
  return null;
}

// ───── auth-redirect ─────

export function safeDashboardNext(value: string | null): string {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/home";

  const url = new URL(value, "https://dashboard.local");
  if (url.pathname === "/dashboard") url.pathname = "/home";
  else if (url.pathname.startsWith("/dashboard/")) url.pathname = url.pathname.slice("/dashboard".length);

  const allowed = dashboardNav.some(
    ({ href }) => url.pathname === href || (href !== "/home" && url.pathname.startsWith(href + "/")),
  );
  return allowed ? url.pathname + url.search + url.hash : "/home";
}
