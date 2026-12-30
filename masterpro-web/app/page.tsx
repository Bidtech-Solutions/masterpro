import { JsonLd } from "@/components/json-ld";
import { homeSections, partners, paths } from "@/lib/config";
import { getHomeSectionProperties, getPropertyTypes } from "@/lib/api-server";
import { buildMetadata, websiteJsonLd } from "@/lib/seo";
import { cn } from "@/lib/utils";

import { type Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Fragment } from "react";
import Image from "next/image";
import { PropertyCard } from "@/components/property-card";

import { HeroSearch, PropertyCarousel, Reveal } from "./page-client";

/** Judul section dengan kata aksen Playfair italic (DESIGN.md §0). */
function SectionHeading({
  title,
  accent,
  as: Tag = "h2",
  className,
  align = "left",
}: {
  title: string;
  accent?: string;
  as?: "h1" | "h2";
  className?: string;
  align?: "left" | "center";
}) {
  return (
    <Tag
      className={cn(
        "font-display text-h2 font-extrabold tracking-tight text-navy-900 md:text-h1",
        align === "center" && "text-center",
        className,
      )}
    >
      {title}
      {accent ? (
        <>
          {" "}
          <span className="font-accent font-normal text-blue-600 italic">{accent}</span>
        </>
      ) : null}
    </Tag>
  );
}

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

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("seo");
  return buildMetadata({
    path: paths.home,
    title: { absolute: t("defaultTitle") },
    description: t("defaultDescription"),
  });
}

/** Beranda (PRD §5.2, desain docs/stitch/home.png). */
export default async function HomePage() {
  const t = await getTranslations("home");
  const [propertyTypes, ...sectionData] = await Promise.all([
    getPropertyTypes(),
    ...homeSections.map((section) => getHomeSectionProperties(section.query)),
  ]);
  // Carousel tanpa data disembunyikan (WEB-H-06); latar bergantian putih / blue-50.
  const sections = homeSections
    .map((section, i) => ({ ...section, properties: sectionData[i] ?? [] }))
    .filter((section) => section.properties.length > 0);
  return (
    <>
      <section className="relative flex min-h-[calc(62svh-5rem)] min-h-[calc(62vh-5rem)] flex-col justify-center overflow-hidden bg-navy-950 px-4 py-12 text-white sm:px-6 md:py-16 lg:px-8">
        <div className="absolute inset-0">
          <Image
            src="/images/hero.jpg"
            alt={t("heroImageAlt")}
            fill
            priority
            sizes="100vw"
            className="animate-hero-zoom object-cover object-center"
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

      {sections.map((section, i) => (
        <PropertyCarousel
          key={section.key}
          variant={i % 2 === 0 ? "light" : "tinted"}
          heading={<SectionHeading title={t(section.title)} accent={t(section.accent)} />}
          seeAllHref={{ pathname: paths.properties, query: { ...section.query } }}
        >
          {section.properties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </PropertyCarousel>
      ))}

      <PartnerMarquee />

      <JsonLd data={websiteJsonLd()} />
    </>
  );
}

/** Marquee logo mitra bank (PRD WEB-H-04). Daftar diulang dua kali untuk loop mulus. */
async function PartnerMarquee() {
  const t = await getTranslations("home");
  return (
    <section className="overflow-hidden border-b border-slate-200 bg-white py-12 md:py-16">
      <div className="container-page">
        <Reveal>
          <SectionHeading
            title={t("partnersTitle")}
            accent={t("partnersAccent")}
            align="center"
            className="mb-6 md:mb-10"
          />
        </Reveal>
        <div className="group relative mx-auto w-full max-w-6xl overflow-hidden py-4">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-white to-transparent md:w-36" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-white to-transparent md:w-36" />
          <div className="flex w-max animate-marquee items-center group-hover:[animation-play-state:paused]">
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                className="flex shrink-0 items-center gap-6 px-3 md:gap-10 md:px-5"
                aria-hidden={copy === 1}
              >
                {partners.map((p) => (
                  <li key={p.name} className="flex h-16 w-36 items-center justify-center md:h-20 md:w-44">
                    <Image
                      src={p.logo}
                      alt={p.name}
                      width={p.width}
                      height={p.height}
                      className="h-10 w-auto object-contain opacity-70 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0 md:h-14"
                    />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
