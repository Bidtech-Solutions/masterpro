"use client";

import { kprDefaults, partners, paths } from "@/lib/config";
import {
  LuArrowLeft,
  LuCalculator,
  LuCheck,
  LuChevronDown,
  LuChevronLeft,
  LuChevronRight,
  LuChevronUp,
  LuCircleCheck,
  LuImages,
  LuInfo,
  LuLink2,
  LuShare2,
  LuX,
} from "react-icons/lu";
import { FaWhatsapp } from "react-icons/fa6";

import { AgentAvatar, agentContact } from "@/components/agent-avatar";
import { hasInAppHistory } from "@/components/navigation-tracker";
import { trackPropertyEvent } from "@/lib/api";
import { calculateKpr, cn, formatPriceFull, propertyShareMessage, whatsappShareUrl, whatsappUrl } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type PropertyDetail, type PropertyDetailFacility, type PropertyDetailImage } from "@/types/property";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { type MouseEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

interface Props {
  /** Tujuan bila tidak ada riwayat di situs ini (mis. dibuka dari tautan WhatsApp). */
  fallbackHref: string;
  className?: string;
}

/**
 * Tombol kembali: memakai riwayat browser bila pengunjung datang dari halaman lain di situs ini
 * (navigasi di dalam aplikasi, atau muat penuh dengan referrer dari domain yang sama),
 * selain itu menuju `fallbackHref`. Tetap berupa tautan sehingga berfungsi tanpa JavaScript.
 */
function BackButton({ fallbackHref, className }: Props) {
  const t = useTranslations("common");
  const router = useRouter();
  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    let sameOriginReferrer = false;
    try {
      sameOriginReferrer =
        document.referrer !== "" && new URL(document.referrer).origin === window.location.origin;
    } catch {
      sameOriginReferrer = false;
    }
    if ((hasInAppHistory() || sameOriginReferrer) && window.history.length > 1) {
      e.preventDefault();
      router.back();
    }
  }
  return (
    <Link
      href={fallbackHref}
      onClick={handleClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 shadow-2xs transition hover:border-blue-300 hover:text-blue-700 active:scale-95",
        className,
      )}
    >
      <LuArrowLeft className="size-4" aria-hidden />
      {t("back")}
    </Link>
  );
}

interface KprCalculatorCardProps {
  initialPrice: number;
}

const fieldLabel = "mb-2 block text-xs font-semibold text-slate-600";

const fieldInput =
  "w-full rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-navy-900 transition outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

/** Simulasi KPR detail properti (PRD WEB-D-07, rumus §7.7). Hanya dirender untuk listing jual. */
function KprCalculatorCard({ initialPrice }: KprCalculatorCardProps) {
  const t = useTranslations("propertyDetail");
  const tCommon = useTranslations("common");
  const { ranges } = kprDefaults;
  const [price, setPrice] = useState<number>(initialPrice > 0 ? initialPrice : kprDefaults.fallbackPrice);
  const [dpPercent, setDpPercent] = useState<number>(kprDefaults.downPaymentPercent);
  const [tenorYears, setTenorYears] = useState<number>(kprDefaults.tenorYears);
  const [interestPercent, setInterestPercent] = useState<number>(kprDefaults.annualInterestPercent);
  const result = useMemo(
    () =>
      calculateKpr({
        price: Math.max(kprDefaults.minPrice, price),
        downPaymentPercent: dpPercent,
        tenorYears,
        annualInterestPercent: interestPercent,
        maxInstallmentToIncome: kprDefaults.maxInstallmentToIncome,
      }),
    [price, dpPercent, tenorYears, interestPercent],
  );
  const money = (v: number) => formatPriceFull(v);
  const priceText = new Intl.NumberFormat("id-ID").format(price);
  const breakdown = [
    { label: t("kprDownPaymentAmount"), value: money(result.downPayment) },
    { label: t("kprLoanPrincipal"), value: money(result.loanAmount) },
    { label: t("kprTotalPayment"), value: money(result.totalPayment) },
    { label: t("kprMinimumIncome"), value: money(result.minimumIncome) },
  ];
  return (
    <section
      aria-labelledby="kpr-title"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-8"
    >
      {/* Header */}
      <div className="mb-6 flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
          <LuCalculator className="size-5" aria-hidden />
        </div>
        <div>
          <h2 id="kpr-title" className="font-display text-xl font-bold text-navy-900">
            {t("kprTitle")}
          </h2>
          <p className="mt-1 text-xs text-slate-500 md:text-sm">{t("kprSubtitle")}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] lg:gap-8">
        {/* Input */}
        <div className="space-y-5">
          <div>
            <label htmlFor="kpr-price" className={fieldLabel}>
              {t("kprPropertyPrice")}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-slate-400">
                Rp
              </span>
              <input
                id="kpr-price"
                type="text"
                inputMode="numeric"
                value={priceText}
                onChange={(e) => setPrice(Number(e.target.value.replace(/\D/g, "")) || 0)}
                className={`${fieldInput} pr-4 pl-10`}
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <label htmlFor="kpr-dp" className="text-xs font-semibold text-slate-600">
                {t("kprDownPayment")}
              </label>
              <span className="text-sm font-bold text-navy-900">
                {dpPercent}%{" "}
                <span className="text-xs font-medium text-slate-500">· {money(result.downPayment)}</span>
              </span>
            </div>
            <input
              id="kpr-dp"
              type="range"
              min={ranges.downPaymentPercent.min}
              max={ranges.downPaymentPercent.max}
              step={ranges.downPaymentPercent.step}
              value={dpPercent}
              onChange={(e) => setDpPercent(Number(e.target.value))}
              className="w-full cursor-pointer accent-blue-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>{ranges.downPaymentPercent.min}%</span>
              <span>{ranges.downPaymentPercent.max}%</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="kpr-tenor" className={fieldLabel}>
                {t("kprTenor")}
              </label>
              <select
                id="kpr-tenor"
                value={tenorYears}
                onChange={(e) => setTenorYears(Number(e.target.value))}
                className={`${fieldInput} cursor-pointer px-3.5`}
              >
                {kprDefaults.tenorOptions.map((years) => (
                  <option key={years} value={years}>
                    {t("kprTenorYears", { years })}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="kpr-interest" className={fieldLabel}>
                {t("kprInterestRate")}
              </label>
              <div className="relative">
                <input
                  id="kpr-interest"
                  type="number"
                  inputMode="decimal"
                  value={interestPercent}
                  onChange={(e) => setInterestPercent(Number(e.target.value))}
                  min={ranges.annualInterestPercent.min}
                  max={ranges.annualInterestPercent.max}
                  step={ranges.annualInterestPercent.step}
                  className={`${fieldInput} pr-9 pl-3.5`}
                />
                <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  %
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Hasil */}
        <div className="flex flex-col rounded-2xl bg-navy-950 p-5 text-white md:p-6" aria-live="polite">
          <span className="text-xs font-semibold text-blue-200">{t("kprMonthlyEstimation")}</span>
          <p className="mt-1.5 font-display text-2xl font-extrabold tracking-tight md:text-[1.75rem]">
            {money(result.monthlyInstallment)}
            <span className="ml-1 text-sm font-medium text-slate-300">{tCommon("perMonth")}</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">{t("kprTenorYears", { years: tenorYears })}</p>

          <dl className="mt-5 space-y-3 border-t border-white/10 pt-4 text-xs">
            {breakdown.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3">
                <dt className="text-slate-300">{row.label}</dt>
                <dd className="text-right font-semibold whitespace-nowrap text-white">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Catatan: disclaimer & bank rekanan */}
      <div className="mt-6 flex flex-col gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <p className="flex items-start gap-1.5">
          <LuInfo className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {t("kprDisclaimer")}
        </p>
        <p className="shrink-0">
          <span className="font-semibold text-slate-600">{t("kprPartnerBanks")}:</span>{" "}
          {partners.map((p) => p.name).join(" · ")}
        </p>
      </div>
      <Link
        href={{ pathname: paths.kpr, query: { harga: price } }}
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
      >
        {t("kprOpenFull")}
        <LuChevronRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}

interface PhotoGalleryProps {
  images: PropertyDetailImage[];
  title: string;
}

function PhotoGallery({ images, title }: PhotoGalleryProps) {
  const t = useTranslations("propertyDetail");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const fullGallery = useMemo(() => [...(images || [])], [images]);
  if (fullGallery.length === 0) {
    return (
      <div className="relative flex aspect-[21/9] w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100 text-slate-400 ring-1 ring-slate-900/10 ring-inset">
        <LuImages className="size-12" aria-hidden />
      </div>
    );
  }
  const heroPhoto = fullGallery[0]!;
  const rightPhotos = fullGallery.slice(1, 5);
  const additionalCount = Math.max(0, fullGallery.length - 5);
  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);
  const nextLightbox = () => {
    if (lightboxIndex !== null) {
      setLightboxIndex((lightboxIndex + 1) % fullGallery.length);
    }
  };
  const prevLightbox = () => {
    if (lightboxIndex !== null) {
      setLightboxIndex((lightboxIndex - 1 + fullGallery.length) % fullGallery.length);
    }
  };
  const activePhoto =
    lightboxIndex !== null && fullGallery[lightboxIndex] ? fullGallery[lightboxIndex] : null;
  return (
    <>
      <section className="grid grid-cols-1 gap-3 md:h-[480px] md:grid-cols-12 md:gap-3.5 lg:h-[520px]">
        {/* Foto Utama / Kiri (Besar) */}
        <div
          onClick={() => openLightbox(0)}
          className={`group relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100 shadow-sm ring-1 ring-slate-900/10 transition-shadow ring-inset hover:shadow-md md:aspect-auto md:h-full md:rounded-3xl ${rightPhotos.length === 0 ? "md:col-span-12" : "md:col-span-7"}`}
        >
          <Image
            unoptimized
            src={heroPhoto.url}
            alt={`${title} - Foto Utama`}
            fill
            priority
            sizes={rightPhotos.length === 0 ? "100vw" : "(max-width: 768px) 100vw, 58vw"}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />

          {/* Top Scrim Gradient (Cinematic Vignette) - kontras universal untuk semua warna gambar */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-slate-950/85 via-slate-950/40 to-transparent sm:h-40 md:h-44" />

          {/* Judul Properti (Universal Contrast: Putih Berbayangan di atas Scrim Gelap) */}
          <div className="pointer-events-none absolute top-4 left-4 z-10 max-w-[88%] select-none sm:top-5 sm:left-5 md:top-6 md:left-6 md:max-w-lg">
            <h2 className="line-clamp-2 font-display text-base leading-tight font-extrabold tracking-tight text-white drop-shadow-md sm:text-lg md:text-xl lg:text-2xl">
              {title}
            </h2>
          </div>

          {/* Badge jumlah total foto di pojok kiri bawah gambar utama */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openLightbox(0);
            }}
            className="absolute bottom-4 left-4 z-10 inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-slate-950/75 px-3 py-1.5 text-xs font-bold text-white shadow-sm backdrop-blur-md transition-colors hover:bg-slate-950/90"
          >
            <LuImages className="size-3.5 text-cyan-300" aria-hidden />
            <span>{fullGallery.length} Foto</span>
          </button>

          <div className="absolute inset-0 bg-slate-900/10 opacity-0 transition-opacity group-hover:opacity-100" />
        </div>

        {/* Kolom Kanan: Gambar Sekunder Selalu Kotak Kecil (Grid 2x2) */}
        {rightPhotos.length > 0 && (
          <div className="grid grid-cols-2 grid-rows-2 gap-3 md:col-span-5 md:h-full md:gap-3.5">
            {rightPhotos.map((photo, idx) => {
              const galleryIdx = idx + 1;
              const isLastSlotWithMore = idx === 3 && additionalCount > 0;
              return (
                <div
                  key={photo.id || galleryIdx}
                  onClick={() => openLightbox(galleryIdx)}
                  className="group relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100 shadow-sm ring-1 ring-slate-900/10 transition-shadow ring-inset hover:shadow-md md:aspect-auto md:h-full md:rounded-3xl"
                >
                  <Image
                    unoptimized
                    src={photo.url}
                    alt={`${title} - Foto ${galleryIdx + 1}`}
                    fill
                    sizes="(max-width: 768px) 50vw, 22vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />

                  {isLastSlotWithMore ? (
                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/60 p-3 text-center text-white backdrop-blur-[1.5px] transition-colors group-hover:bg-slate-950/70">
                      <div className="mb-1.5 flex size-10 items-center justify-center rounded-xl border border-cyan-400/50 bg-cyan-500/20 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.35)] backdrop-blur-md md:size-11">
                        <LuImages className="size-5 md:size-5.5" aria-hidden />
                      </div>
                      <span className="font-display text-base font-extrabold tracking-wide text-white drop-shadow-sm md:text-lg lg:text-xl">
                        {t("photoCountOverlay", { count: additionalCount })}
                      </span>
                      <span className="mt-0.5 text-[11px] font-medium text-slate-200/90 drop-shadow-xs md:text-xs">
                        {t("viewAllPhotos")}
                      </span>
                    </div>
                  ) : (
                    <div className="absolute inset-0 bg-slate-900/10 opacity-0 transition-opacity group-hover:opacity-100" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Lightbox Modal Resolusi Penuh */}
      {lightboxIndex !== null && activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md"
        >
          {/* Header Lightbox */}
          <div className="absolute top-4 right-4 left-4 z-20 flex items-center justify-between text-white md:top-6 md:right-6 md:left-6">
            <div className="text-sm font-semibold tracking-wide text-slate-300">
              {lightboxIndex + 1} / {fullGallery.length} • {title}
            </div>
            <button
              type="button"
              onClick={closeLightbox}
              className="cursor-pointer rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
              aria-label={t("close")}
            >
              <LuX className="size-6" aria-hidden />
            </button>
          </div>

          {/* Tombol Navigasi Sebelumnya */}
          <button
            type="button"
            onClick={prevLightbox}
            className="absolute left-3 z-20 cursor-pointer rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-white/25 md:left-6"
            aria-label="Previous"
          >
            <LuChevronLeft className="size-6 md:size-8" aria-hidden />
          </button>

          {/* Area Foto Utama Resolusi Penuh */}
          <div className="relative h-[80vh] w-[90vw] max-w-6xl">
            <Image
              unoptimized
              src={activePhoto.url}
              alt={`${title} - Foto ${lightboxIndex + 1}`}
              fill
              className="object-contain"
              sizes="95vw"
            />
          </div>

          {/* Tombol Navigasi Berikutnya */}
          <button
            type="button"
            onClick={nextLightbox}
            className="absolute right-3 z-20 cursor-pointer rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-white/25 md:right-6"
            aria-label="Next"
          >
            <LuChevronRight className="size-6 md:size-8" aria-hidden />
          </button>
        </div>
      )}
    </>
  );
}

interface PropertyDescriptionProps {
  description: string;
  facilities?: PropertyDetailFacility[];
  /** Fasilitas tambahan per listing (PRD PRP-18), tampil setelah fasilitas baku. */
  customFacilities?: string[];
}

function PropertyDescription({ description, facilities = [], customFacilities = [] }: PropertyDescriptionProps) {
  const t = useTranslations("propertyDetail");
  const [expanded, setExpanded] = useState(false);
  // Tombol "Selengkapnya" hanya muncul bila isi melebihi tinggi ringkas.
  const [overflowing, setOverflowing] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const check = () => setOverflowing(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const collapsible = overflowing || expanded;
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-8">
      <h2 className="mb-4 font-display text-xl font-bold text-navy-900">{t("description")}</h2>

      {/* Kontainer Teks dengan Efek Gradien & Toggle */}
      <div className="relative">
        <div
          ref={contentRef}
          className={cn(
            "prose prose-slate max-w-none space-y-4 text-sm leading-relaxed text-slate-600 md:text-base",
            !expanded && "max-h-48 overflow-hidden",
          )}
        >
          {description.split("\n\n").map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}

          {/* Fasilitas Terdaftar (jika ada) */}
          {(facilities.length > 0 || customFacilities.length > 0) && (
            <div className="not-prose pt-4">
              <h4 className="mb-2.5 text-sm font-bold text-navy-900">{t("unitFacilities")}</h4>
              <div className="flex flex-wrap gap-2">
                {[
                  ...facilities.map((f) => ({ key: `f-${f.id}`, name: f.name_id })),
                  ...customFacilities.map((name, i) => ({ key: `c-${i}`, name })),
                ].map((item) => (
                  <span
                    key={item.key}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    <LuCircleCheck className="size-3.5 text-blue-600" aria-hidden />
                    {item.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Gradien Fade Out saat tertutup */}
        {collapsible && !expanded && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white to-transparent" />
        )}
      </div>

      {/* Tombol Toggle */}
      <div className={cn("mt-4 flex justify-start border-t border-slate-100 pt-2", !collapsible && "hidden")}>
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 transition-colors hover:text-blue-700"
        >
          {expanded ? (
            <>
              {t("readLess")} <LuChevronUp className="size-4" aria-hidden />
            </>
          ) : (
            <>
              {t("readMore")} <LuChevronDown className="size-4" aria-hidden />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

interface PropertyDetailSidebarProps {
  property: PropertyDetail;
  /** URL absolut halaman detail untuk tombol bagikan (WEB-D-09). */
  shareUrl: string;
}

function PropertyDetailSidebar({ property: p, shareUrl }: PropertyDetailSidebarProps) {
  const t = useTranslations("propertyDetail");
  const tCommon = useTranslations("common");
  // Format harga properti
  const formattedPrice = formatPriceFull(p.price);
  const period =
    p.rent_period === "monthly"
      ? tCommon("perMonth")
      : p.rent_period === "yearly"
        ? tCommon("perYear")
        : null;
  // Listing perusahaan memakai nama & WhatsApp admin MasterPro, sama dengan kartu properti.
  const { isCompany, name: agentName, whatsappNumber } = agentContact(p.agent);
  const waMessage = t("whatsappPrefill", {
    agentName,
    title: p.title,
    code: p.code,
  });
  const waLink = whatsappUrl(whatsappNumber, waMessage);
  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      {/* Kartu Utama Harga & Agen */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card transition-shadow hover:shadow-card-hover">
        {/* Harga */}
        <div>
          <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            {t("propertyPrice")}
          </span>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="font-display text-2xl font-extrabold tracking-tight text-navy-900 lg:text-3xl">
              {formattedPrice}
            </span>
            {period && <span className="text-sm font-semibold text-slate-500">{period}</span>}
          </div>
        </div>

        {/* Garis Pemisah */}
        <hr className="my-5 border-slate-100" />

        {/* Profil Agen */}
        <div className="mb-6 flex items-center gap-3.5">
          <AgentAvatar agent={p.agent} />

          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-base font-bold text-navy-900">{agentName}</h3>
            <p className="truncate text-xs font-medium text-slate-500">
              {tCommon(isCompany ? "companyListing" : "agentOffice")}
            </p>
          </div>
        </div>

        {/* Tombol Hubungi Agen; listing perusahaan ke WhatsApp admin */}
        {whatsappNumber && (
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackPropertyEvent(p.slug, "whatsapp_click")}
            className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-center text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-all hover:bg-[#15803D] hover:shadow-md hover:shadow-emerald-600/30 active:scale-98"
          >
            <FaWhatsapp
              className="size-5 shrink-0 fill-current transition-transform duration-300 group-hover:scale-110"
              aria-hidden
            />
            <span>{tCommon("contactAgent")}</span>
          </a>
        )}

        <hr className="my-5 border-slate-100" />

        <ShareButtons message={propertyShareMessage(p, shareUrl)} title={p.title} url={shareUrl} />
      </div>
    </aside>
  );
}

const noopSubscribe = () => () => {};

const detectNativeShare = () => typeof navigator.share === "function";

const serverNativeShare = () => false;

interface ShareButtonsProps {
  /** Pesan lengkap untuk WhatsApp / Web Share (PRD §7.6 "Bagikan listing"). */
  message: string;
  title: string;
  url: string;
}

/** Tombol bagikan listing: WhatsApp, salin tautan, dan Web Share API bila tersedia (PRD WEB-D-09). */
function ShareButtons({ message, title, url }: ShareButtonsProps) {
  const t = useTranslations("propertyDetail");
  const [copied, setCopied] = useState(false);
  // Server merender tanpa tombol "Lainnya"; klien menambahkannya setelah hidrasi bila didukung.
  const canNativeShare = useSyncExternalStore(noopSubscribe, detectNativeShare, serverNativeShare);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard ditolak (mis. konteks tidak aman) — biarkan pengguna menyalin dari bilah alamat.
    }
  }
  async function nativeShare() {
    try {
      await navigator.share({ title, text: message });
    } catch {
      // Pengguna membatalkan dialog bagikan.
    }
  }
  const buttonClass =
    "inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-navy-900 transition hover:border-blue-300 hover:text-blue-700";
  return (
    <div>
      <p className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">{t("shareTitle")}</p>
      <div className="flex flex-wrap gap-2">
        <a href={whatsappShareUrl(message)} target="_blank" rel="noopener noreferrer" className={buttonClass}>
          <LuShare2 className="size-3.5 text-emerald-600" aria-hidden />
          {t("shareWhatsapp")}
        </a>
        <button type="button" onClick={copyLink} className={buttonClass} aria-live="polite">
          {copied ? (
            <LuCheck className="size-3.5 text-emerald-600" aria-hidden />
          ) : (
            <LuLink2 className="size-3.5" aria-hidden />
          )}
          {copied ? t("shareCopied") : t("shareCopy")}
        </button>
        {canNativeShare && (
          <button type="button" onClick={nativeShare} className={buttonClass}>
            <LuShare2 className="size-3.5" aria-hidden />
            {t("shareMore")}
          </button>
        )}
      </div>
    </div>
  );
}

export {
  BackButton,
  KprCalculatorCard,
  PhotoGallery,
  PropertyDescription,
  PropertyDetailSidebar,
};
