"use client";

import { cn, formatArea, formatPriceFull, propertyInquiryMessage, whatsappUrl } from "@/lib/utils";
import { trackPropertyEvent } from "@/lib/api";
import { paths, priceRanges, propertiesUrl, serviceCity, site } from "@/lib/config";
import Image from "next/image";
import { FaWhatsapp } from "react-icons/fa6";
import {
  LuArrowRight,
  LuBanknote,
  LuBath,
  LuBedDouble,
  LuBuilding2,
  LuChevronDown,
  LuChevronLeft,
  LuChevronRight,
  LuHouse,
  LuImages,
  LuLandPlot,
  LuMapPin,
  LuRuler,
  LuSearch,
} from "react-icons/lu";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PropertyCard as PropertyCardData, PropertyType } from "@/types/property";
import useEmblaCarousel from "embla-carousel-react";

import { useTranslations } from "next-intl";
import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";

interface Props {
  children: ReactNode;
  /** Jeda (ms) sebelum muncul — untuk efek berurutan antar elemen. */
  delay?: number;
  className?: string;
}

/**
 * Memunculkan konten dengan fade + geser naik saat masuk viewport (sekali saja).
 * Gaya ada di globals.css (`[data-reveal]`); otomatis tampil tanpa animasi bila
 * JavaScript mati atau pengguna memilih `prefers-reduced-motion`.
 */
function Reveal({ children, delay = 0, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      data-reveal={shown ? "shown" : ""}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
      className={className}
    >
      {children}
    </div>
  );
}

interface PropertyCarouselProps {
  heading: ReactNode;
  seeAllHref: {
    pathname: typeof paths.properties;
    query: Record<string, string>;
  };
  /** Kartu listing (dirender di server, dibungkus slide di sini). */
  children: ReactNode;
  variant?: "light" | "tinted";
}

const mobileArrow =
  "flex size-10 items-center justify-center rounded-full border border-slate-200 bg-white text-navy-900 shadow-md transition-all duration-200 active:scale-95 active:bg-blue-600 active:text-white disabled:opacity-40";

/** Section carousel listing Beranda (PRD WEB-H-02/03, DESIGN.md §0). */
function PropertyCarousel({ heading, seeAllHref, children, variant = "light" }: PropertyCarouselProps) {
  const t = useTranslations("common");
  const [ref, api] = useEmblaCarousel({ align: "start", slidesToScroll: 1, loop: true });
  const [canPrev, setCanPrev] = useState(true);
  const [canNext, setCanNext] = useState(true);
  const [selected, setSelected] = useState(0);
  const rawSlides = Children.toArray(children);
  const count = rawSlides.length;
  // Jika kartu listing ada 2 atau 3 (misal data demo sewa), gandakan kartu agar Embla memiliki
  // slide yang cukup (4 atau 6) untuk melakukan looping scroll tanpa batas.
  const slides =
    count > 1 && count <= 3
      ? [
          ...rawSlides,
          ...rawSlides.map((child, i) =>
            isValidElement(child)
              ? cloneElement(child, { key: `dup-${i}` } as Record<string, unknown>)
              : child,
          ),
        ]
      : rawSlides;
  const update = useCallback(() => {
    if (!api) return;
    setCanPrev(api.canScrollPrev());
    setCanNext(api.canScrollNext());
    setSelected(api.selectedScrollSnap());
  }, [api]);
  useEffect(() => {
    if (!api) return;
    const frame = requestAnimationFrame(update);
    api.on("select", update).on("reInit", update);
    return () => {
      cancelAnimationFrame(frame);
      api.off("select", update).off("reInit", update);
    };
  }, [api, update]);
  return (
    <section
      className={cn("py-12 md:py-20", variant === "tinted" && "border-y border-blue-100/60 bg-blue-50/75")}
    >
      <div className="container-page">
        {/* Header bar: Judul di kiri, Lihat Semua di kanan */}
        <Reveal className="mb-6 flex flex-col items-start gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4 md:mb-8">
          <div className="min-w-0">{heading}</div>
          <div className="shrink-0">
            <Link
              href={seeAllHref}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border border-blue-100 px-4 py-2 font-display text-xs font-bold whitespace-nowrap text-blue-700 shadow-sm transition-all hover:bg-blue-600 hover:text-white active:scale-95 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-body-sm",
                variant === "tinted" ? "bg-white" : "bg-blue-50",
              )}
            >
              {t("seeAll")}
              <LuArrowRight className="size-4 sm:size-[18px]" aria-hidden />
            </Link>
          </div>
        </Reveal>

        {/* Carousel Area dengan Tombol Slide di Kiri dan Kanan */}
        <div className="relative">
          {/* Tombol Geser Kiri */}
          <button
            type="button"
            className={cn(
              "absolute top-1/2 -left-3 z-20 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-navy-900 shadow-lg transition-all duration-200 hover:border-blue-600 hover:bg-blue-600 hover:text-white active:scale-95 sm:-left-5 sm:flex",
              !canPrev && "pointer-events-none opacity-40",
            )}
            onClick={() => api?.scrollPrev()}
            disabled={!canPrev}
            aria-label={t("previous")}
          >
            <LuChevronLeft className="size-6" aria-hidden />
          </button>

          {/* Embla Viewport */}
          <div className="-mx-3 cursor-grab overflow-hidden px-3 py-2 active:cursor-grabbing" ref={ref}>
            <div className="-ml-4 flex touch-pan-y sm:-ml-6">
              {slides.map((child, idx) => (
                <div
                  key={idx}
                  className="flex min-w-0 shrink-0 grow-0 basis-[85%] flex-col pl-4 sm:basis-1/2 sm:pl-6 lg:basis-1/3"
                >
                  {/* 3 kartu pertama muncul berurutan; kartu yang digeser masuk langsung tampil tanpa jeda */}
                  <Reveal delay={idx < 3 ? idx * 110 : 0} className="flex h-full flex-col">
                    {child}
                  </Reveal>
                </div>
              ))}
            </div>
          </div>

          {/* Tombol Geser Kanan */}
          <button
            type="button"
            className={cn(
              "absolute top-1/2 -right-3 z-20 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-navy-900 shadow-lg transition-all duration-200 hover:border-blue-600 hover:bg-blue-600 hover:text-white active:scale-95 sm:-right-5 sm:flex",
              !canNext && "pointer-events-none opacity-40",
            )}
            onClick={() => api?.scrollNext()}
            disabled={!canNext}
            aria-label={t("next")}
          >
            <LuChevronRight className="size-6" aria-hidden />
          </button>
        </div>

        {/* Kontrol geser khusus mobile: panah + indikator titik di bawah carousel */}
        {count > 1 ? (
          <div className="mt-5 flex items-center justify-center gap-4 sm:hidden">
            <button
              type="button"
              className={mobileArrow}
              onClick={() => api?.scrollPrev()}
              disabled={!canPrev}
              aria-label={t("previous")}
            >
              <LuChevronLeft className="size-5" aria-hidden />
            </button>
            <div className="flex items-center gap-1.5">
              {rawSlides.map((_, i) => {
                const active = selected % count === i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => api?.scrollTo(i)}
                    aria-label={`${i + 1} / ${count}`}
                    aria-current={active}
                    className={cn(
                      "h-2 rounded-full transition-all duration-300",
                      active ? "w-6 bg-blue-600" : "w-2 bg-slate-300 hover:bg-slate-400",
                    )}
                  />
                );
              })}
            </div>
            <button
              type="button"
              className={mobileArrow}
              onClick={() => api?.scrollNext()}
              disabled={!canNext}
              aria-label={t("next")}
            >
              <LuChevronRight className="size-5" aria-hidden />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

interface HeroSearchProps {
  propertyTypes: PropertyType[];
}

/** Kotak pencarian hero sesuai master_pro_landing_page (1).html. Lokasi = kecamatan Kota Batam (PRD WEB-H-01). */
function HeroSearch({ propertyTypes }: HeroSearchProps) {
  const t = useTranslations("home");
  const router = useRouter();
  const [name, setName] = useState("");
  const [district, setDistrict] = useState("");
  const [type, setType] = useState("");
  const [price, setPrice] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const range = priceRanges.find((r) => r.value === price);
    const query: Record<string, string> = {};
    // Nama properti dan kecamatan sama-sama dikirim lewat `q` (API.md §7.1): pencarian teks API
    // mencocokkan judul, kecamatan, dan alamat sekaligus, jadi keduanya dapat digabung.
    const keyword = [name.trim(), district].filter(Boolean).join(" ");
    if (keyword) query.q = keyword;
    if (type) query.type = type;
    if (range && "min" in range) query.min_price = String(range.min);
    if (range && "max" in range) query.max_price = String(range.max);
    router.push(propertiesUrl(query));
  }

  return (
    <div className="relative z-30 mt-10 md:mt-14">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-2xl shadow-slate-950/40 sm:p-5 lg:p-6">
        <form
          id="propertySearchForm"
          onSubmit={submit}
          role="search"
          className="grid grid-cols-1 items-center gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]"
        >
          {/* Field 0: Nama Properti */}
          <div className="relative">
            <label
              htmlFor="searchName"
              className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
            >
              {t("searchName")}
            </label>
            <div className="relative flex items-center">
              <LuHouse className="pointer-events-none absolute left-3 size-5 text-slate-400" aria-hidden />
              <input
                id="searchName"
                type="search"
                name="q"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                autoComplete="off"
                placeholder={t("searchNamePlaceholder")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-10 text-sm font-semibold text-slate-800 transition placeholder:font-medium placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Field 1: Lokasi */}
          <div className="relative">
            <label
              htmlFor="searchLocation"
              className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
            >
              {t("searchLocation")}
            </label>
            <div className="relative flex items-center">
              <LuMapPin className="pointer-events-none absolute left-3 size-5 text-slate-400" aria-hidden />
              <select
                id="searchLocation"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-8 pl-10 text-sm font-semibold text-slate-800 transition focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              >
                <option value="">{t("searchLocationAll", { city: serviceCity.shortName })}</option>
                {serviceCity.districts.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
              <LuChevronDown
                className="pointer-events-none absolute right-3 size-4 text-slate-400"
                aria-hidden
              />
            </div>
          </div>

          {/* Field 2: Tipe Properti */}
          <div className="relative">
            <label
              htmlFor="propertyType"
              className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
            >
              {t("searchType")}
            </label>
            <div className="relative flex items-center">
              <LuBuilding2
                className="pointer-events-none absolute left-3 size-5 text-slate-400"
                aria-hidden
              />
              <select
                id="propertyType"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-8 pl-10 text-sm font-semibold text-slate-800 transition focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              >
                <option value="">{t("searchTypeAll")}</option>
                {propertyTypes.map((pt) => (
                  <option key={pt.id} value={pt.slug}>
                    {pt.name_id}
                  </option>
                ))}
              </select>
              <LuChevronDown
                className="pointer-events-none absolute right-3 size-4 text-slate-400"
                aria-hidden
              />
            </div>
          </div>

          {/* Field 3: Rentang Harga */}
          <div className="relative">
            <label
              htmlFor="priceRange"
              className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-400 uppercase"
            >
              {t("searchPrice")}
            </label>
            <div className="relative flex items-center">
              <LuBanknote className="pointer-events-none absolute left-3 size-5 text-slate-400" aria-hidden />
              <select
                id="priceRange"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-8 pl-10 text-sm font-semibold text-slate-800 transition focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              >
                <option value="">{t("searchPriceAll")}</option>
                {priceRanges.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <LuChevronDown
                className="pointer-events-none absolute right-3 size-4 text-slate-400"
                aria-hidden
              />
            </div>
          </div>

          {/* Field 4: Tombol Cari (hanya ikon; label tetap ada untuk pembaca layar & tooltip) */}
          <div className="pt-2 md:col-span-2 lg:col-span-1 lg:pt-5">
            <button
              type="submit"
              aria-label={t("searchSubmit")}
              title={t("searchSubmit")}
              className="flex h-[42px] w-full items-center justify-center rounded-xl bg-blue-600 text-white shadow-card transition-all hover:bg-blue-700 hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95 lg:w-[42px]"
            >
              <LuSearch className="size-5 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface PropertyCardProps {
  property: PropertyCardData;
  /** compact = kartu Beranda & Katalog standar; full = katalog dengan spesifikasi teknis tambahan. */
  variant?: "compact" | "full";
  priority?: boolean;
  className?: string;
}

/** Kartu listing properti dengan rasio arsitektural 3:2 dan elevasi mewah (PRD WEB-H-02/03, WEB-P-04). */
function PropertyCard({ property: p, variant = "compact", priority, className }: PropertyCardProps) {
  const t = useTranslations("common");
  const href = paths.property(p.slug);
  const detailUrl = new URL(href, site.url).toString();
  const period =
    p.rent_period === "monthly" ? t("perMonth") : p.rent_period === "yearly" ? t("perYear") : null;
  const place = [p.location.district, p.location.city.name].filter(Boolean).join(", ");

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_-2px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_16px_32px_-8px_rgba(15,23,42,0.12)]",
        className,
      )}
    >
      <Link
        href={href}
        className="relative block aspect-[3/2] overflow-hidden border-b border-slate-100 bg-slate-100 ring-1 ring-slate-900/10 ring-inset"
        tabIndex={-1}
        aria-hidden
      >
        {p.cover_image ? (
          <Image
            unoptimized
            src={p.cover_image.url}
            alt={t("photoAlt", { title: p.title, n: 1 })}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 400px, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-300">
            <LuHouse className="size-12" aria-hidden />
          </div>
        )}

        {/* Gradasi Vignette Bawah untuk Kontras Badge Kaca */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />

        {/* Indikator Jumlah Foto */}
        {p.image_count > 0 ? (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-md bg-navy-950/70 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
            <LuImages className="size-3" aria-hidden />
            {p.image_count}
          </span>
        ) : null}

        {/* Lencana Khusus Varian Full */}
        {variant === "full" ? (
          <div className="absolute top-3 left-3 flex gap-1.5">
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-[11px] font-bold text-white shadow-sm",
                p.listing_type === "sale" ? "bg-navy-900/90" : "bg-blue-600/90",
              )}
            >
              {t(p.listing_type)}
            </span>
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-[11px] font-semibold shadow-sm",
                p.market_type === "primary"
                  ? "border border-amber-300 bg-amber-50 text-amber-800"
                  : "bg-white/90 text-slate-700",
              )}
            >
              {t(p.market_type)}
            </span>
          </div>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-5.5">
        <div>
          {/* Harga Listing */}
          <div className="mb-1.5 text-xl font-extrabold tracking-tight text-blue-600 tabular-nums sm:text-2xl">
            {formatPriceFull(p.price)}
            {period ? (
              <span className="font-sans text-xs font-semibold text-slate-400 sm:text-sm"> {period}</span>
            ) : null}
          </div>

          {/* Judul Properti */}
          {p.availability === "rented" && (
            <span className="mb-2 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              {t("rentedNow")}
            </span>
          )}
          <h3 className="mb-2 line-clamp-1 font-display text-base leading-snug font-bold text-slate-900 transition-colors group-hover:text-blue-600 sm:text-lg">
            <Link href={href}>{p.title}</Link>
          </h3>

          {/* Lokasi */}
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 sm:text-sm">
            <LuMapPin className="size-3.5 shrink-0 text-blue-500 sm:size-4" aria-hidden />
            <span className="truncate">{place}</span>
          </p>

          {variant === "full" ? <Specs p={p} /> : null}
        </div>

        {/* Baris Tombol Aksi (Dual CTA) */}
        <div className="mt-5 grid gap-2.5 border-t border-slate-100 pt-3.5 has-[a:nth-child(2)]:grid-cols-[2fr_3fr] sm:gap-3 sm:has-[a:nth-child(2)]:grid-cols-2">
          <Link
            href={href}
            className="group/btn flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center text-xs font-bold text-slate-700 transition-all hover:border-blue-600 hover:bg-blue-50/50 hover:text-blue-600 active:scale-95 sm:text-sm"
          >
            <span>{t("detail")}</span>
            <LuArrowRight
              className="size-3.5 transition-transform group-hover/btn:translate-x-0.5"
              aria-hidden
            />
          </Link>
          {p.agent.whatsapp_number && (
            <a
              href={whatsappUrl(p.agent.whatsapp_number, propertyInquiryMessage(p, detailUrl))}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackPropertyEvent(p.slug, "whatsapp_click")}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 py-2.5 text-center text-xs font-bold whitespace-nowrap text-white shadow-sm shadow-emerald-600/20 transition-all hover:bg-[#15803D] hover:shadow-md hover:shadow-emerald-600/30 active:scale-95 sm:text-sm"
            >
              <FaWhatsapp className="size-4 shrink-0 fill-current" aria-hidden />
              <span>{t("contactAgent")}</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function Specs({ p }: { p: PropertyCardData }) {
  const t = useTranslations("common.spec");
  const items = [
    p.bedrooms != null && { icon: LuBedDouble, label: t("bedrooms", { n: p.bedrooms }) },
    p.bathrooms != null && { icon: LuBath, label: t("bathrooms", { n: p.bathrooms }) },
    p.land_area != null && {
      icon: LuLandPlot,
      label: t("landArea", { area: formatArea(p.land_area) }),
    },
    p.building_area != null && {
      icon: LuRuler,
      label: t("buildingArea", { area: formatArea(p.building_area) }),
    },
  ].filter(Boolean) as { icon: typeof LuBath; label: string }[];
  if (items.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-caption text-slate-700">
      {items.map(({ icon: Icon, label }) => (
        <li key={label} className="inline-flex items-center gap-1">
          <Icon className="size-3.5 text-slate-400" aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}

export { PropertyCard, HeroSearch, PropertyCarousel, Reveal };
