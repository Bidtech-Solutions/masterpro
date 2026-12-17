"use client";

import { cn, formatArea, formatPriceFull, propertyInquiryMessage, whatsappUrl } from "@/lib/utils";
import { trackPropertyEvent } from "@/lib/api";
import { paths, priceRanges, propertiesUrl, serviceCity, site } from "@/lib/config";
import Link from "next/link";
import Image from "next/image";
import { FaWhatsapp } from "react-icons/fa6";
import {
  LuArrowRight,
  LuBanknote,
  LuBath,
  LuBedDouble,
  LuBuilding2,
  LuChevronDown,
  LuHouse,
  LuImages,
  LuLandPlot,
  LuMapPin,
  LuRuler,
  LuSearch,
  LuSlidersHorizontal,
  LuX,
} from "react-icons/lu";

import { useRouter } from "next/navigation";
import type { PropertyCard as PropertyCardData, PropertyType } from "@/types/property";

import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";

interface Props {
  propertyTypes: PropertyType[];
  searchParams: Record<string, string | string[] | undefined>;
}

function PropertyFilterSidebar({ propertyTypes, searchParams }: Props) {
  const t = useTranslations("properties");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Helper membaca string dari searchParams
  const getParam = (key: string): string => {
    const val = searchParams[key];
    if (Array.isArray(val)) return val[0] ?? "";
    return val ?? "";
  };
  // State lokal filter
  const [listing, setListing] = useState<string>(getParam("listing"));
  const [marketTypes, setMarketTypes] = useState<string[]>(() => {
    const m = getParam("market");
    return m ? m.split(",") : [];
  });
  const [selectedTypes, setSelectedTypes] = useState<string[]>(() => {
    const tp = getParam("type");
    return tp ? tp.split(",") : [];
  });
  const [minPrice, setMinPrice] = useState<string>(getParam("min_price"));
  const [maxPrice, setMaxPrice] = useState<string>(getParam("max_price"));
  // Sinkronisasi jika searchParams URL berubah (misal dari Hero Search)
  const [prevParams, setPrevParams] = useState(searchParams);
  if (prevParams !== searchParams) {
    setPrevParams(searchParams);
    setListing(getParam("listing"));
    const m = getParam("market");
    setMarketTypes(m ? m.split(",") : []);
    const tp = getParam("type");
    setSelectedTypes(tp ? tp.split(",") : []);
    setMinPrice(getParam("min_price"));
    setMaxPrice(getParam("max_price"));
  }
  // Handler toggle listing (Beli / Sewa)
  function handleListingToggle(val: "sale" | "rent") {
    setListing((prev) => (prev === val ? "" : val));
  }
  // Handler toggle market segment (Primary / Secondary)
  function handleMarketToggle(val: "primary" | "secondary") {
    setMarketTypes((prev) => (prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]));
  }
  // Handler toggle tipe properti
  function handleTypeToggle(slug: string) {
    setSelectedTypes((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
  }
  // Format angka ke format rupiah ribuan (misal 1000000 -> 1.000.000)
  function formatNumber(val: string) {
    const numeric = val.replace(/\D/g, "");
    if (!numeric) return "";
    return new Intl.NumberFormat("id-ID").format(Number(numeric));
  }
  function handlePriceChange(val: string, setter: (v: string) => void) {
    const numeric = val.replace(/\D/g, "");
    setter(numeric);
  }
  // Terapkan filter ke URL
  function applyFilters() {
    const query: Record<string, string> = {};
    // Pertahankan kota atau query pencarian dari hero bar jika ada
    const city = getParam("city");
    if (city) query.city = city;
    const q = getParam("q");
    if (q) query.q = q;
    if (listing) query.listing = listing;
    if (marketTypes.length > 0) query.market = marketTypes.join(",");
    if (selectedTypes.length > 0) query.type = selectedTypes.join(",");
    let finalMin = minPrice;
    let finalMax = maxPrice;
    if (finalMin && finalMax && Number(finalMin) > Number(finalMax)) {
      finalMin = maxPrice;
      finalMax = minPrice;
      setMinPrice(finalMin);
      setMaxPrice(finalMax);
    }
    if (finalMin) query.min_price = finalMin;
    if (finalMax) query.max_price = finalMax;
    startTransition(() => {
      router.push(propertiesUrl(query));
      setMobileOpen(false);
    });
  }
  // Reset semua filter
  function handleReset() {
    setListing("");
    setMarketTypes([]);
    setSelectedTypes([]);
    setMinPrice("");
    setMaxPrice("");
    startTransition(() => {
      router.push(paths.properties);
      setMobileOpen(false);
    });
  }
  // Format nama tipe properti sesuai gambar referensi
  function getTypeName(pt: PropertyType) {
    if (pt.slug === "rumah") return "Rumah Tinggal";
    if (pt.slug === "apartemen") return "Apartemen & Kondominium";
    if (pt.slug === "ruko") return "Ruko / Shophouse";
    if (pt.slug === "kos") return "Kost / Guesthouse";
    if (pt.slug === "tanah") return "Tanah & Lahan Kavling";
    return pt.name_id;
  }
  const filterContent = (
    <div className="space-y-4">
      {/* Header: Ikon + Judul + Reset */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <LuSlidersHorizontal className="size-4.5 text-blue-600" aria-hidden />
          <h2 className="font-display text-base font-bold text-slate-900">{t("filtersTitle")}</h2>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="text-xs font-bold text-blue-600 transition hover:text-blue-700 hover:underline"
        >
          {t("reset")}
        </button>
      </div>

      {/* 1. Tipe Listing */}
      <div>
        <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">{t("listingType")}</h3>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => handleListingToggle("sale")}
            className={cn(
              "rounded-lg py-2 text-center text-xs font-bold transition-all sm:text-sm",
              listing === "sale"
                ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                : "text-slate-600 hover:text-slate-900",
            )}
          >
            {t("buySale")}
          </button>
          <button
            type="button"
            onClick={() => handleListingToggle("rent")}
            className={cn(
              "rounded-lg py-2 text-center text-xs font-bold transition-all sm:text-sm",
              listing === "rent"
                ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                : "text-slate-600 hover:text-slate-900",
            )}
          >
            {t("rent")}
          </button>
        </div>
      </div>

      {/* 2. Segmen Pasar */}
      <div>
        <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
          {t("marketSegment")}
        </h3>
        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 select-none sm:text-sm">
            <input
              type="checkbox"
              checked={marketTypes.includes("primary")}
              onChange={() => handleMarketToggle("primary")}
              className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{t("primaryNew")}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 select-none sm:text-sm">
            <input
              type="checkbox"
              checked={marketTypes.includes("secondary")}
              onChange={() => handleMarketToggle("secondary")}
              className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{t("secondaryReady")}</span>
          </label>
        </div>
      </div>

      {/* 3. Tipe Properti */}
      <div>
        <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
          {t("propertyType")}
        </h3>
        <div className="space-y-2">
          {propertyTypes.map((pt) => {
            const isChecked = selectedTypes.includes(pt.slug);
            return (
              <label
                key={pt.id}
                className="flex cursor-pointer items-center justify-between text-xs font-medium text-slate-700 select-none sm:text-sm"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleTypeToggle(pt.slug)}
                    className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{getTypeName(pt)}</span>
                </div>
                {pt.active_listing_count > 0 ? (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                    {pt.active_listing_count}
                  </span>
                ) : null}
              </label>
            );
          })}
        </div>
      </div>

      {/* 4. Rentang Harga (Rp) */}
      <div>
        <h3 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">{t("priceRange")}</h3>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="filter-min-price" className="mb-1 block text-[11px] font-semibold text-slate-500">
              {t("minPrice")}
            </label>
            <input
              id="filter-min-price"
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={formatNumber(minPrice)}
              onChange={(e) => handlePriceChange(e.target.value, setMinPrice)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-center text-xs font-semibold text-slate-800 transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none sm:text-sm"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="mb-1 block text-[11px] font-semibold text-slate-500">
              {t("maxPrice")}
            </label>
            <input
              id="filter-max-price"
              type="text"
              inputMode="numeric"
              placeholder="Tak terbatas"
              value={formatNumber(maxPrice)}
              onChange={(e) => handlePriceChange(e.target.value, setMaxPrice)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-center text-xs font-semibold text-slate-800 transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none sm:text-sm"
            />
          </div>
        </div>
      </div>

      {/* Tombol Terapkan Filter */}
      <div className="pt-1">
        <button
          type="button"
          onClick={applyFilters}
          disabled={isPending}
          className="w-full rounded-xl bg-blue-600 py-3 text-center text-xs font-bold text-white shadow-md shadow-blue-500/20 transition-all hover:bg-blue-700 active:scale-95 disabled:opacity-70 sm:text-sm"
        >
          {isPending ? "Memuat..." : t("applyFilter")}
        </button>
      </div>
    </div>
  );
  return (
    <>
      {/* Tombol Mobile Toggle Filter */}
      <div className="mb-6 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-800 shadow-sm transition hover:border-blue-600 hover:text-blue-600"
        >
          <LuSlidersHorizontal className="size-4 text-blue-600" aria-hidden />
          <span>{t("filtersTitle")}</span>
        </button>
      </div>

      {/* Desktop Sidebar Card yang mengikuti saat scroll - Rapi & Tanpa Scrollbar */}
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:w-80 lg:shrink-0 lg:self-start">
        <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm">{filterContent}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex bg-navy-950/60 backdrop-blur-sm lg:hidden">
          <div className="relative ml-auto flex h-full w-full max-w-sm flex-col bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-5 right-5 flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:text-slate-900"
            >
              <LuX className="size-5" aria-hidden />
            </button>
            <div className="mt-4 flex-1 overflow-y-auto pr-1">{filterContent}</div>
          </div>
        </div>
      ) : null}
    </>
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

export { PropertyCard, HeroSearch, PropertyFilterSidebar };
