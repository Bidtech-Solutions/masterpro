import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { paths, propertiesUrl } from "@/lib/config";
import { getPropertyTypes, listPublicProperties, webQueryToApi } from "@/lib/api-server";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

import { type Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Fragment } from "react";
import Image from "next/image";
import { PropertyCard } from "@/components/property-card";

import { HeroSearch, PropertyFilterSidebar } from "./page-client";

// Halaman membaca searchParams → dirender dinamis; data API di-cache 60 dtk (PRD §9.2).
const STAGGER = 70;

interface AnimatedWordsProps {
  text: string;
  /** Urutan kata pertama — dipakai saat satu judul terdiri dari beberapa potongan teks. */
  startIndex?: number;
  /** Jeda dasar (ms) sebelum kata pertama muncul. */
  baseDelay?: number;
  /** Jeda antar kata (ms). */
  stagger?: number;
  /** Kelas untuk setiap kata (mis. gaya aksen). */
  wordClassName?: string;
}

/**
 * Animasi teks per kata (naik + blur → jelas) murni CSS, aman di Server Component.
 * Setiap kata dibungkus `overflow-hidden` agar terlihat "terbit" dari garis dasar.
 */
function AnimatedWords({
  text,
  startIndex = 0,
  baseDelay = 0,
  stagger = 70,
  wordClassName,
}: AnimatedWordsProps) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          {/* pr/-mr kecil agar ujung huruf italic tidak terpotong overflow-hidden */}
          <span className="-mr-[0.08em] inline-block overflow-hidden pr-[0.08em] pb-[0.12em] align-bottom">
            <span
              className="inline-block animate-word-rise whitespace-nowrap"
              style={{ animationDelay: `${baseDelay + (startIndex + i) * stagger}ms` }}
            >
              {/* Gaya kata di span terpisah agar animasinya (mis. shimmer) tidak menimpa animasi terbit */}
              <span className={cn("inline-block", wordClassName)}>{word}</span>
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

/**
 * Judul + subjudul hero (WEB-H-01) dengan animasi teks per kata.
 * Dipakai di Beranda (h1) dan katalog properti.
 */
export async function HeroHeading() {
  const t = await getTranslations("home");
  const title = t("heroTitle");
  const accent = t("heroTitleAccent");
  const suffix = t("heroTitleSuffix");

  const titleWords = title.split(/\s+/).filter(Boolean).length;
  const accentWords = accent.split(/\s+/).filter(Boolean).length;
  const totalWords = titleWords + accentWords + suffix.split(/\s+/).filter(Boolean).length;
  // Subjudul & kotak pencarian muncul tepat setelah kata terakhir mulai terbit.
  const afterTitle = totalWords * STAGGER + 150;

  return (
    <div className="max-w-4xl space-y-4 lg:max-w-5xl">
      <h1 className="font-display text-[2rem] leading-[1.15] font-extrabold tracking-tight text-balance sm:text-display-mobile md:text-display lg:text-[3.25rem]">
        <AnimatedWords text={title} stagger={STAGGER} /> <br className="hidden sm:inline" />
        <AnimatedWords
          text={accent}
          startIndex={titleWords}
          stagger={STAGGER}
          wordClassName="font-accent font-normal italic text-shimmer"
        />{" "}
        <AnimatedWords text={suffix} startIndex={titleWords + accentWords} stagger={STAGGER} />
      </h1>
      <p
        className="max-w-2xl animate-fade-up pt-1 text-base leading-relaxed font-normal text-slate-300 sm:text-lg"
        style={{ animationDelay: `${afterTitle}ms` }}
      >
        {t("heroSubtitle")}
      </p>
    </div>
  );
}

export async function generateMetadata({ searchParams }: PageProps<"/properti">): Promise<Metadata> {
  const sp = await searchParams;
  const t = await getTranslations("seo");
  const tp = await getTranslations("properties");
  // Filter selain listing/type/page → noindex (PRD §9.3). `city` diabaikan karena katalog khusus Batam.
  const indexable = Object.keys(sp).every((k) => ["listing", "type", "page"].includes(k));
  // Canonical memuat filter yang boleh diindeks agar halaman terfilter tidak ber-canonical ke katalog polos.
  const query: Record<string, string> = {};
  if (indexable) {
    for (const k of ["listing", "type"]) {
      const v = [sp[k]].flat()[0];
      if (v) query[k] = v;
    }
    const page = Number([sp.page].flat()[0]);
    if (Number.isInteger(page) && page > 1) query.page = String(page);
  }
  return buildMetadata({
    path: propertiesUrl(query),
    title: tp("title"),
    description: t("propertiesDescription"),
    noindex: !indexable,
  });
}

/**
 * Katalog properti (PRD §5.3).
 */
export default async function PropertiesPage({ searchParams }: PageProps<"/properti">) {
  const t = await getTranslations("properties");
  const th = await getTranslations("home");
  const sp = await searchParams;
  const query = webQueryToApi(sp);
  const [result, propertyTypes] = await Promise.all([listPublicProperties(query), getPropertyTypes()]);
  const items = result?.data ?? [];
  const meta = result?.meta;
  return (
    <>
      {/* Hero Section Banner dengan Form Pencarian Horizontal */}
      <section className="relative overflow-hidden bg-navy-950 px-4 py-12 text-white sm:px-6 md:py-16 lg:px-8">
        <div className="absolute inset-0">
          <Image
            src="/images/hero.jpg"
            alt={th("heroImageAlt")}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0A1128]/72 via-[#0A1128]/80 to-[#0A1128]/88" />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <HeroHeading />
          <div className="animate-fade-up [animation-delay:900ms]">
            <HeroSearch propertyTypes={propertyTypes} />
          </div>
        </div>
      </section>

      {/* Main Content: Layout Dua Kolom (Sidebar Filter & Grid Properti) */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
          {/* Kolom Kiri: Sidebar Filter */}
          <PropertyFilterSidebar propertyTypes={propertyTypes} searchParams={sp} />

          {/* Kolom Kanan: Grid Properti & Pagination */}
          <div className="min-w-0 flex-1">
            {items.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {items.map((p, i) => (
                  <PropertyCard key={p.id} property={p} priority={i < 2} />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-20 text-center">
                <p className="mb-2 font-display text-2xl font-bold text-navy-900">{t("empty")}</p>
                <p className="mb-6 text-sm text-slate-500">{t("emptyHint")}</p>
                <Link
                  href={paths.properties}
                  className="inline-flex rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95"
                >
                  {t("resetFilters")}
                </Link>
              </div>
            )}

            {meta && meta.total_pages > 1 ? (
              <Pagination
                page={meta.page}
                totalPages={meta.total_pages}
                searchParams={sp}
                label={t("pagination")}
              />
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}

/** Paginasi bernomor ber-URL `?page=n` (PRD WEB-P-06). */
function Pagination({
  page,
  totalPages,
  searchParams,
  label,
}: {
  page: number;
  totalPages: number;
  searchParams: Record<string, string | string[] | undefined>;
  label: string;
}) {
  const t = useTranslations("properties");
  const hrefFor = (n: number) => {
    const query: Record<string, string> = {};
    for (const [k, v] of Object.entries(searchParams)) {
      if (k !== "page" && typeof v === "string") query[k] = v;
    }
    if (n > 1) query.page = String(n);
    return { pathname: paths.properties, query };
  };
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1,
  );
  return (
    <nav aria-label={label} className="mt-14 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
      {/* Tombol Sebelumnya */}
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-600 hover:text-blue-600 sm:text-sm"
        >
          <LuChevronLeft className="size-4" aria-hidden />
          <span>{t("paginationPrev")}</span>
        </Link>
      ) : (
        <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-slate-100 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-300 sm:text-sm">
          <LuChevronLeft className="size-4" aria-hidden />
          <span>{t("paginationPrev")}</span>
        </span>
      )}

      {/* Angka Halaman */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {pages.map((n, i) => (
          <span key={n} className="flex items-center gap-1.5 sm:gap-2">
            {i > 0 && n - (pages[i - 1] ?? n) > 1 ? (
              <span className="px-1 text-sm font-bold text-slate-400">…</span>
            ) : null}
            <Link
              href={hrefFor(n)}
              aria-current={n === page ? "page" : undefined}
              className={cn(
                "flex size-9 items-center justify-center rounded-xl text-xs font-bold transition-all sm:size-10 sm:text-sm",
                n === page
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-blue-600 hover:text-blue-600",
              )}
            >
              {n}
            </Link>
          </span>
        ))}
      </div>

      {/* Tombol Selanjutnya */}
      {page < totalPages ? (
        <Link
          href={hrefFor(page + 1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-600 hover:text-blue-600 sm:text-sm"
        >
          <span>{t("paginationNext")}</span>
          <LuChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-slate-100 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-300 sm:text-sm">
          <span>{t("paginationNext")}</span>
          <LuChevronRight className="size-4" aria-hidden />
        </span>
      )}
    </nav>
  );
}
