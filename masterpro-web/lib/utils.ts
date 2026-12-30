import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import type { PropertyCard } from "@/types/property";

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

// ───── format ─────

const nf = (max: number) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: max });

/** Harga lengkap: "Rp 1.250.000.000". PRD WEB-G-05. */
export function formatPriceFull(value: number): string {
  return `Rp ${nf(0).format(value)}`;
}

/** Harga ringkas untuk kartu: "Rp 1,25 M", "Rp 850 jt", "Rp 3,5 jt". PRD WEB-G-05. */
export function formatPriceShort(value: number): string {
  if (value >= 1_000_000_000) return `Rp ${nf(2).format(value / 1_000_000_000)} M`;
  if (value >= 1_000_000) return `Rp ${nf(2).format(value / 1_000_000)} jt`;
  return formatPriceFull(value);
}

/** Luas: "120 m²" / "120,5 m²". */
export function formatArea(value: number): string {
  return `${nf(2).format(value)} m²`;
}

// ───── kpr ─────

/** Simulasi KPR anuitas (PRD §7.7). Fungsi murni — diuji di kpr.test.ts. */
export interface KprInput {
  price: number;
  downPaymentPercent: number;
  tenorYears: number;
  annualInterestPercent: number;
  maxInstallmentToIncome?: number;
}

export interface KprResult {
  downPayment: number;
  loanAmount: number;
  monthlyInstallment: number;
  totalPayment: number;
  minimumIncome: number;
}

export function calculateKpr(input: KprInput): KprResult {
  const ratio = input.maxInstallmentToIncome ?? 0.3;
  const downPayment = Math.round((input.price * input.downPaymentPercent) / 100);
  const loanAmount = input.price - downPayment;
  const n = Math.max(1, Math.round(input.tenorYears * 12));
  const r = input.annualInterestPercent / 100 / 12;
  const monthly = r === 0 ? loanAmount / n : (loanAmount * r) / (1 - Math.pow(1 + r, -n));
  const monthlyInstallment = Math.round(monthly);
  return {
    downPayment,
    loanAmount,
    monthlyInstallment,
    totalPayment: Math.round(monthly * n),
    minimumIncome: Math.round(monthly / ratio),
  };
}

// ───── whatsapp ─────

/** Normalisasi nomor Indonesia ke format wa.me: 08xx / +62xx / 62xx → 62xx. */
export function normalizeWhatsapp(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function whatsappUrl(number: string, message: string): string {
  return `https://wa.me/${normalizeWhatsapp(number)}?text=${encodeURIComponent(message)}`;
}

/** URL bagikan ke WhatsApp tanpa nomor tujuan — pengguna memilih kontak sendiri (PRD WEB-D-09). */
export function whatsappShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/** Pesan template ke agen untuk satu listing (PRD §7.6). */
export function propertyInquiryMessage(p: PropertyCard, detailUrl: string): string {
  const price = formatPriceFull(p.price);
  const city = p.location.city.name;
  return `Halo ${p.agent.name}, saya tertarik dengan properti "${p.title}" (Kode: ${p.code}) seharga ${price} di ${city}. Apakah masih tersedia? ${detailUrl}`;
}

/** Data minimum untuk ringkasan bagikan (cocok untuk PropertyCard maupun PropertyDetail). */
export type ShareableProperty = Pick<
  PropertyCard,
  "title" | "price" | "rent_period" | "location" | "land_area" | "building_area" | "bedrooms" | "bathrooms"
> & { agent: { name: string; agent_code: string } };

const shareLabels = {
  bed: "KT",
  bath: "KM",
  land: "LT",
  building: "LB",
  agent: "Agen",
  monthly: "/bulan",
  yearly: "/tahun",
} as const;

/** Spesifikasi ringkas: "3 KT · 2 KM · LT 120 m² · LB 140 m²" — field kosong dilewati. */
export function propertySpecSummary(p: ShareableProperty): string {
  const l = shareLabels;
  return [
    p.bedrooms ? `${p.bedrooms} ${l.bed}` : null,
    p.bathrooms ? `${p.bathrooms} ${l.bath}` : null,
    p.land_area ? `${l.land} ${formatArea(p.land_area)}` : null,
    p.building_area ? `${l.building} ${formatArea(p.building_area)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

function priceWithPeriod(p: ShareableProperty): string {
  const l = shareLabels;
  const period = p.rent_period === "monthly" ? l.monthly : p.rent_period === "yearly" ? l.yearly : "";
  return `${formatPriceFull(p.price)}${period}`;
}

function placeOf(p: ShareableProperty): string {
  return [p.location.district, p.location.city.name].filter(Boolean).join(", ");
}

/** Pesan "Bagikan listing" ke WhatsApp (PRD §7.6): judul, lokasi, spesifikasi, harga, agen, tautan. */
export function propertyShareMessage(p: ShareableProperty, detailUrl: string): string {
  const specs = propertySpecSummary(p);
  return [
    `*${p.title}*`,
    `📍 ${placeOf(p)}`,
    specs ? `🏠 ${specs}` : null,
    `💰 ${priceWithPeriod(p)}`,
    `👤 ${shareLabels.agent}: ${p.agent.name}${p.agent.agent_code ? ` (${p.agent.agent_code})` : ""}`,
    "",
    detailUrl,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

/** Ringkasan satu baris untuk meta description / og:description (PRD WEB-D-09). */
export function propertyShareDescription(p: ShareableProperty): string {
  const specs = propertySpecSummary(p);
  return [p.title, placeOf(p), specs || null, priceWithPeriod(p), `${shareLabels.agent}: ${p.agent.name}`]
    .filter(Boolean)
    .join(" · ");
}

// ───── nama ─────

/** Inisial maks. dua huruf untuk foto profil yang kosong. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
