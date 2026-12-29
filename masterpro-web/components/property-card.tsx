"use client";

import Image from "next/image";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useRef, useState, type PointerEvent } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import {
  LuChevronLeft,
  LuChevronRight,
  LuHouse,
  LuMapPin,
} from "react-icons/lu";

import { trackPropertyEvent } from "@/lib/api";
import { paths, site } from "@/lib/config";
import { cn, formatArea, formatPriceShort, propertyInquiryMessage, whatsappUrl } from "@/lib/utils";
import type { ImageMini, PropertyCard as PropertyCardData } from "@/types/property";

import { AgentAvatar, agentContact } from "./agent-avatar";

type CardStatus = "saleNew" | "saleUsed" | "rent" | "rented" | "sold";

/** Status kartu (PRD WEB-H-07): Dijual – Baru/Bekas & Disewa aktif; Tersewa & Terjual nonaktif. */
function cardStatus(p: PropertyCardData): CardStatus {
  if (p.listing_type === "rent") return p.availability === "rented" ? "rented" : "rent";
  if (p.availability === "sold") return "sold";
  return p.market_type === "primary" ? "saleNew" : "saleUsed";
}

const inactiveStatuses: CardStatus[] = ["rented", "sold"];

/** Jarak geser minimum (px) agar dianggap swipe foto, bukan klik. */
const swipeThreshold = 40;

interface PropertyCardProps {
  property: PropertyCardData;
  /** Foto pertama dimuat lebih awal (kartu di atas lipatan). */
  priority?: boolean;
  className?: string;
}

/**
 * Kartu properti bersama untuk Beranda, Katalog, dan Properti Serupa (PRD WEB-H-07, DESIGN.md §6.3):
 * carousel foto, badge status & tipe, harga, lokasi, spesifikasi, dan baris agen + tombol WhatsApp.
 */
function PropertyCard({ property: p, priority, className }: PropertyCardProps) {
  const t = useTranslations("common");
  const format = useFormatter();
  const href = paths.property(p.slug);
  const detailUrl = new URL(href, site.url).toString();
  const period = p.rent_period === "monthly" ? t("perMonth") : p.rent_period === "yearly" ? t("perYear") : null;
  const place = [p.location.district, p.location.city.name].filter(Boolean).join(", ");
  const status = cardStatus(p);
  const images: ImageMini[] = p.images?.length ? p.images : p.cover_image ? [p.cover_image] : [];

  const { isCompany, name: agentName, whatsappNumber: waNumber } = agentContact(p.agent);

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_-2px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_32px_-8px_rgba(15,23,42,0.12)]",
        className,
      )}
    >
      <PhotoCarousel
        images={images}
        title={p.title}
        href={href}
        priority={priority}
        statusLabel={t(`status.${status}`)}
        statusInactive={inactiveStatuses.includes(status)}
      />

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <Link href={href} className="block">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-display text-xl font-extrabold tracking-tight text-navy-950 tabular-nums">
              {formatPriceShort(p.price)}
              {period ? <span className="text-xs font-semibold text-slate-500 sm:text-sm"> {period}</span> : null}
              {p.is_price_negotiable ? (
                <span className="ml-2 align-middle text-[11px] font-semibold text-slate-500">{t("negotiable")}</span>
              ) : null}
            </p>
            {p.published_at ? (
              <time dateTime={p.published_at} className="shrink-0 text-xs text-slate-500">
                {format.dateTime(new Date(p.published_at), {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  timeZone: "Asia/Jakarta",
                })}
              </time>
            ) : null}
          </div>
          <h3 className="mt-2 line-clamp-2 text-sm leading-6 font-semibold text-slate-800 transition-colors group-hover:text-blue-600">
            <span className="mr-2 inline-block rounded-full bg-blue-600 px-2.5 align-[1px] text-[11px] leading-5 font-bold tracking-wide text-white uppercase">
              {p.property_type.name_id}
            </span>
            {p.title}
          </h3>
        </Link>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <LuMapPin className="size-3.5 shrink-0 text-blue-500" aria-hidden />
          <span className="truncate">{place}</span>
        </p>
        <Specs p={p} />

        {/* Baris agen + WhatsApp (bukan bagian tautan detail) */}
        <div className="mt-auto pt-4">
          <div className="flex items-center gap-3 border-t border-slate-100 pt-3.5">
            <AgentAvatar agent={p.agent} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-navy-950">{agentName}</span>
              <span className="block truncate text-xs font-medium text-slate-500">
                {t(isCompany ? "companyListing" : "agentOffice")}
              </span>
            </span>
            <a
              href={whatsappUrl(waNumber, propertyInquiryMessage(p, detailUrl))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("whatsappAgent", { name: agentName })}
              onClick={() => trackPropertyEvent(p.slug, "whatsapp_click")}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#1FB457] active:scale-95"
            >
              <FaWhatsapp className="size-4" aria-hidden />
              {t("whatsapp")}
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

interface PhotoCarouselProps {
  images: ImageMini[];
  title: string;
  href: string;
  priority?: boolean;
  statusLabel: string;
  statusInactive: boolean;
}

/** Carousel foto di dalam kartu: panah, titik, dan swipe (maks. 5 foto dari API). */
function PhotoCarousel({
  images,
  title,
  href,
  priority,
  statusLabel,
  statusInactive,
}: PhotoCarouselProps) {
  const t = useTranslations("common");
  const [index, setIndex] = useState(0);
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);
  const total = images.length;
  const multiple = total > 1;

  const go = (next: number) => setIndex((next + total) % total);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!multiple) return;
    // Cegah carousel Beranda ikut tergeser saat pengguna menggeser foto di dalam kartu.
    e.stopPropagation();
    startX.current = e.clientX;
    swiped.current = false;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) >= swipeThreshold) {
      swiped.current = true;
      go(index + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <div
      className="relative aspect-[4/3] overflow-hidden bg-slate-100"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (startX.current = null)}
    >
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden
        draggable={false}
        onClick={(e) => {
          // Swipe foto tidak boleh membuka detail.
          if (swiped.current) {
            e.preventDefault();
            swiped.current = false;
          }
        }}
        className="absolute inset-0 block"
      >
        {total > 0 ? (
          <div
            className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {images.map((img, i) => (
              <div key={img.url} className="relative h-full w-full shrink-0">
                <Image
                  unoptimized
                  src={img.url}
                  alt={t("photoAlt", { title, n: i + 1 })}
                  fill
                  draggable={false}
                  priority={priority && i === 0}
                  loading={priority && i === 0 ? undefined : "lazy"}
                  sizes="(min-width: 1280px) 400px, (min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-slate-300">
            <LuHouse className="size-12" aria-hidden />
          </div>
        )}
      </Link>

      {/* Gradasi bawah untuk kontras titik carousel */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent" />

      <span
        className={cn(
          "pointer-events-none absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold text-white shadow-sm",
          statusInactive ? "bg-slate-500" : "bg-blue-600",
        )}
      >
        {statusLabel}
      </span>
      {multiple ? (
        <>
          <button
            type="button"
            aria-label={t("prevPhoto")}
            onClick={() => go(index - 1)}
            className="absolute top-1/2 left-2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy-900 shadow-md transition-opacity hover:bg-white focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
          >
            <LuChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label={t("nextPhoto")}
            onClick={() => go(index + 1)}
            className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy-900 shadow-md transition-opacity hover:bg-white focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
          >
            <LuChevronRight className="size-4" aria-hidden />
          </button>
          <div
            className="pointer-events-none absolute inset-x-0 bottom-3.5 flex justify-center gap-1.5"
            role="status"
            aria-label={t("photoPosition", { n: index + 1, total })}
          >
            {images.map((img, i) => (
              <span
                key={img.url}
                className={cn(
                  "h-2 rounded-full bg-white shadow-sm transition-all",
                  i === index ? "w-6" : "w-2 opacity-60",
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

/** Spesifikasi ringkas gaya "LT: 120 m²  LB: 90 m²  KT: 3  KM: 2"; yang kosong dilewati. */
function Specs({ p }: { p: PropertyCardData }) {
  const t = useTranslations("common.spec");
  const items = [
    p.land_area != null && { label: t("landArea"), value: formatArea(p.land_area) },
    p.building_area != null && { label: t("buildingArea"), value: formatArea(p.building_area) },
    p.bedrooms != null && { label: t("bedrooms"), value: String(p.bedrooms) },
    p.bathrooms != null && { label: t("bathrooms"), value: String(p.bathrooms) },
    // Jumlah kamar hanya diisi untuk tipe kos (PRD §7.4).
    p.total_rooms != null && { label: t("totalRooms"), value: String(p.total_rooms) },
  ].filter(Boolean) as { label: string; value: string }[];
  if (items.length === 0) return null;
  return (
    <dl className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
      {items.map(({ label, value }) => (
        <div key={label} className="inline-flex gap-1">
          <dt className="font-bold text-navy-950">{label}:</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export { PropertyCard };
