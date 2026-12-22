import { type Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import Image from "next/image";
import { type ReactNode } from "react";
import { type IconType } from "react-icons";
import {
  FaEnvelope,
  FaFacebookF,
  FaInstagram,
  FaPhone,
  FaTiktok,
  FaWhatsapp,
} from "react-icons/fa6";
import {
  LuArrowUpRight,
  LuBadgeCheck,
  LuBath,
  LuBedDouble,
  LuBriefcase,
  LuChevronDown,
  LuClipboardList,
  LuGraduationCap,
  LuHandshake,
  LuKeyRound,
  LuMapPin,
  LuRuler,
  LuShare2,
  LuTrendingUp,
  LuUser,
  LuUsers,
} from "react-icons/lu";

import {
  commissionExample,
  commissionRates,
  footerPropertyLinks,
  popularDistricts,
  serviceCity,
  sharingThreshold,
  site,
} from "@/lib/config";
import { cn, formatRupiah, whatsappUrl } from "@/lib/utils";

import {
  FacilitiesAccordion,
  FloatingLandingHeader,
  LandingMotionShell,
  MobileStickyCtaBar,
  ProgramStorytellingSection,
  SimulatorSectionCommissionSimulator,
} from "./page-client";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("landing");
  const title = t("metaTitle");
  const description = t("metaDescription");
  const image = { url: site.ogImage, width: 1200, height: 630, alt: t("metaImageAlt") };
  return {
    robots: { index: true, follow: true },
    metadataBase: new URL(site.url),
    title: { absolute: title },
    description,
    alternates: { canonical: site.url },
    openGraph: {
      title,
      description,
      url: site.url,
      siteName: site.name,
      type: "website",
      locale: "id_ID",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  url: site.webUrl,
  logo: new URL(site.logo, site.url).href,
};

/** Landing page program agen (PRD §6.7: A3 konten wajib + A4 CTA WhatsApp + B9 simulator). */
export default async function LandingPage() {
  const [t, messages] = await Promise.all([getTranslations("landing"), getMessages()]);
  const registerHref = whatsappUrl(site.contact.whatsappAdmin, t("whatsappMessage"));

  return (
    <NextIntlClientProvider locale="id" messages={{ landing: messages.landing }}>
      <div className="relative">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }}
        />
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-navy-900 focus:shadow-popover"
        >
          {t("skipToContent")}
        </a>
        <LandingMotionShell />
        <FloatingLandingHeader registerHref={registerHref} />
        <main
          id="konten"
          className="relative z-10 w-full max-w-full overflow-x-clip bg-white shadow-[0_24px_60px_rgba(7,23,55,0.14)]"
        >
          <Hero registerHref={registerHref} />
          <ProgramSection />
          <CommissionSection />
          <SimulatorSection />
          <NetworkSection />
          <FacilitiesSection />
          <RegisterSection registerHref={registerHref} />
        </main>
        <LandingFooter />
        <MobileStickyCtaBar registerHref={registerHref} />
      </div>
    </NextIntlClientProvider>
  );
}

const heroRightClipIds = ["hero-clip-strip-1", "hero-clip-strip-2", "hero-clip-strip-3"] as const;

async function Hero({ registerHref }: { registerHref: string }) {
  const t = await getTranslations("landing");
  return (
    <section
      id="atas"
      className="relative isolate flex min-h-dvh items-center overflow-hidden bg-navy-950 text-white"
    >
      {/* Background Foto Properti + Overlay Biru MasterPro */}
      <div data-hero-bg className="absolute inset-0 -z-20 will-change-transform">
        <Image
          src="/images/agent-hero.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[60%_center] lg:object-[center_52%]"
        />
      </div>
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-r from-navy-950/92 via-navy-900/80 to-blue-700/62"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-b from-navy-950/65 via-blue-600/12 to-navy-950/85"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 right-[-4rem] -z-10 size-[34rem] rounded-full bg-sky-400/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 left-[-6rem] -z-10 size-[28rem] rounded-full bg-blue-500/20 blur-3xl"
      />

      <div className="relative container-page grid gap-6 pt-20 pb-8 sm:gap-9 sm:pt-26 sm:pb-14 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pt-28 lg:pb-20">
        {/* Left: Crisp White Editorial Typography + Single Primary WA CTA + Subtle Flow Link */}
        <div className="lg:col-span-6">
          <div data-hero-stagger className="inline-flex items-center gap-3">
            <span className="inline-flex items-center" aria-hidden>
              <span className="size-4 rounded-full bg-sky-300" />
              <span className="-ml-1.5 size-4 rounded-full bg-blue-500 ring-2 ring-navy-950" />
            </span>
            <p className="font-display text-xs font-bold tracking-[0.18em] text-sky-300 uppercase sm:text-sm">
              {t("heroEyebrow")}
            </p>
          </div>

          <h1
            data-hero-stagger
            className="mt-3 max-w-[16ch] font-display text-[clamp(2.1rem,7.2vw,4.35rem)] leading-[1.05] font-extrabold tracking-[-0.035em] text-balance text-white sm:mt-5"
          >
            {t("heroTitleLead")}{" "}
            <span className="block pb-1 font-accent leading-[1.12] font-medium text-sky-300 italic">
              {t("heroTitleAccent")}
            </span>
          </h1>

          <p
            data-hero-stagger
            className="mt-3 max-w-lg text-sm leading-relaxed text-blue-100 sm:mt-5 sm:text-lg"
          >
            {t("heroSubtitle")}
          </p>

          <div
            data-hero-stagger
            className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3 sm:mt-9 sm:gap-y-4"
          >
            <a
              href={registerHref}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-action group inline-flex min-h-13 w-full items-center justify-between gap-4 rounded-full bg-sky-300 py-1.5 pr-1.5 pl-6 font-display text-sm font-extrabold text-navy-950 shadow-popover hover:bg-blue-100 focus-visible:outline-white sm:w-auto sm:justify-start"
            >
              <span className="inline-flex items-center gap-2.5">
                <FaWhatsapp className="size-4 shrink-0" aria-hidden />
                <span>{t("heroCtaRegister")}</span>
              </span>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-950 text-sky-300 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                <LuArrowUpRight className="size-4" aria-hidden />
              </span>
            </a>
          </div>
        </div>

        {/* Right: Curved Organic Collage (SVG Bezier clipPath) + Hairline Curved Frame */}
        <div className="relative mx-auto w-full max-w-[18.5rem] sm:max-w-[26rem] lg:col-span-6 lg:max-w-none">
          {/* Shared objectBoundingBox curved clipPaths for seamless organic S-curve seams */}
          <svg aria-hidden className="pointer-events-none absolute size-0 overflow-hidden">
            <defs>
              <clipPath id="hero-clip-left" clipPathUnits="objectBoundingBox">
                <path d="M 0.12 0.24 L 0.40 0.24 Q 0.45 0.24 0.465 0.30 C 0.505 0.44 0.505 0.58 0.465 0.71 Q 0.45 0.76 0.40 0.76 L 0.12 0.76 Q 0.06 0.76 0.06 0.70 L 0.06 0.30 Q 0.06 0.24 0.12 0.24 Z" />
              </clipPath>
              <clipPath id="hero-clip-strip-1" clipPathUnits="objectBoundingBox">
                <path d="M 0.46 0.05 L 0.80 0.05 Q 0.88 0.05 0.91 0.13 C 0.935 0.19 0.95 0.25 0.955 0.28 Q 0.96 0.33 0.91 0.33 L 0.555 0.33 Q 0.505 0.33 0.495 0.28 C 0.48 0.22 0.455 0.15 0.435 0.11 Q 0.415 0.05 0.46 0.05 Z" />
              </clipPath>
              <clipPath id="hero-clip-strip-2" clipPathUnits="objectBoundingBox">
                <path d="M 0.56 0.365 L 0.915 0.365 Q 0.965 0.365 0.97 0.42 C 0.98 0.48 0.98 0.52 0.97 0.58 Q 0.965 0.635 0.915 0.635 L 0.56 0.635 Q 0.51 0.635 0.52 0.58 C 0.532 0.52 0.532 0.48 0.52 0.42 Q 0.51 0.365 0.56 0.365 Z" />
              </clipPath>
              <clipPath id="hero-clip-strip-3" clipPathUnits="objectBoundingBox">
                <path d="M 0.555 0.67 L 0.91 0.67 Q 0.96 0.67 0.955 0.72 C 0.95 0.75 0.935 0.81 0.91 0.87 Q 0.88 0.95 0.80 0.95 L 0.46 0.95 Q 0.415 0.95 0.435 0.89 C 0.455 0.85 0.48 0.78 0.495 0.72 Q 0.505 0.67 0.555 0.67 Z" />
              </clipPath>
            </defs>
          </svg>

          <div className="relative aspect-[560/540] w-full">
            {/* Ornamental Curved Wireframe Arc Frame */}
            <svg
              viewBox="0 0 560 540"
              fill="none"
              aria-hidden
              className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible"
            >
              <defs>
                <linearGradient id="hero-frame-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#5ECFFF" stopOpacity="0.85" />
                  <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#3FC1F5" stopOpacity="0.85" />
                </linearGradient>
              </defs>
              {/* Top-left curved frame arc */}
              <path
                data-hero-frame
                d="M 22 250 V 140 Q 22 106 56 106 H 196"
                stroke="url(#hero-frame-grad)"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Outer right curved halo arc hugging the 3 organic strips */}
              <path
                data-hero-frame-dashed
                d="M 464 16 C 524 44, 558 156, 558 270 C 558 384, 524 494, 464 522"
                stroke="url(#hero-frame-grad)"
                strokeWidth="1.75"
                strokeDasharray="8 8"
                strokeLinecap="round"
              />
            </svg>

            {/* Left Curved Vertical Photo Panel */}
            <div
              data-hero-collage
              style={{ clipPath: "url(#hero-clip-left)" }}
              className="group absolute inset-0 drop-shadow-[0_18px_36px_rgba(3,10,28,0.45)]"
            >
              <div className="relative top-[23%] left-[5%] h-[54%] w-[46%] overflow-hidden bg-navy-900">
                <Image
                  src="/images/hero/hero-agent-left.webp"
                  alt={t("heroCollageLeftAlt")}
                  fill
                  priority
                  sizes="(min-width: 1024px) 24vw, 46vw"
                  className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </div>
            </div>

            {/* Right 3 Stacked Curved Continuous Photo Strips */}
            <div
              role="img"
              aria-label={t("heroCollageRightAlt")}
              className="absolute inset-0"
            >
              {heroRightClipIds.map((clipId) => (
                <div
                  key={clipId}
                  data-hero-collage
                  style={{ clipPath: `url(#${clipId})` }}
                  className="group absolute inset-0"
                >
                  <div className="relative top-[4%] left-[40%] h-[92%] w-[60%] overflow-hidden bg-navy-900">
                    <Image
                      src="/images/hero/hero-agent-right.webp"
                      alt=""
                      fill
                      priority
                      sizes="(min-width: 1024px) 32vw, 60vw"
                      className="object-cover object-[50%_18%] transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Konten wajib 1 (A3): Alur 5 tahap agen 100% freelance dengan GSAP Animated Path Journey. */
function ProgramSection() {
  return <ProgramStorytellingSection />;
}

/**
 * Kartu contoh listing Rp 1 M pada bagian komisi: gambaran properti MasterPro agar pengunjung
 * membayangkan komisi dari properti nyata. Ilustrasi saja (foto & spesifikasi contoh, bukan listing asli).
 */
async function ExampleListingCard({ compact = false }: { compact?: boolean }) {
  const t = await getTranslations("landing");
  const specs = [
    { Icon: LuBedDouble, label: t("commissionPropertyBedrooms") },
    { Icon: LuBath, label: t("commissionPropertyBathrooms") },
    { Icon: LuRuler, label: t("commissionPropertyArea") },
  ];

  return (
    <article
      className={cn(
        "overflow-hidden bg-white",
        compact ? "flex border-b border-slate-200/80" : "bezel-core shadow-card",
      )}
    >
      <div
        className={cn(
          "relative shrink-0 bg-slate-100",
          compact ? "w-[38%] min-h-28" : "aspect-[4/3] w-full",
        )}
      >
        <Image
          src="/images/cta/cta-house-1.webp"
          alt={t("commissionPropertyImageAlt")}
          fill
          sizes={compact ? "(max-width: 1023px) 38vw, 0px" : "(min-width: 1024px) 40vw, 0px"}
          className="object-cover"
        />
        <span className="absolute top-2.5 left-2.5 rounded-full bg-navy-950/80 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase backdrop-blur-sm">
          {t("commissionPropertyTag")}
        </span>
      </div>
      <div className={cn("min-w-0 flex-1", compact ? "px-3.5 py-3" : "p-5")}>
        <p
          className={cn(
            "font-display font-extrabold tracking-tight text-blue-700 tabular-nums",
            compact ? "text-lg" : "text-2xl",
          )}
        >
          {t("commissionExamplePrice")}
        </p>
        <h3
          className={cn(
            "mt-0.5 font-display font-bold text-navy-900",
            compact ? "text-sm" : "text-lg",
          )}
        >
          {t("commissionPropertyTitle")}
        </h3>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <LuMapPin className="size-3.5 shrink-0 text-blue-600" aria-hidden />
          {t("commissionPropertyLocation")}
        </p>
        <ul
          className={cn(
            "flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 text-xs font-semibold text-slate-600",
            compact ? "mt-2 pt-2" : "mt-4 pt-4",
          )}
        >
          {specs.map(({ Icon, label }) => (
            <li key={label} className="flex items-center gap-1.5">
              <Icon className="size-3.5 text-slate-400" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

/** Konten wajib 2 (A3): Pinned Split + GSAP Stacking Cards ber-bar proporsi kanan. */
async function CommissionSection() {
  const t = await getTranslations("landing");
  const example = commissionExample;

  const cards = [
    {
      Icon: LuClipboardList,
      tag: t("commissionListingTag"),
      percent: commissionRates.listingOfGross,
      title: t("commissionListingTitle"),
      description: t("commissionListingText"),
      amount: example.listing.agent,
      stickyClass: "lg:sticky lg:top-28",
    },
    {
      Icon: LuHandshake,
      tag: t("commissionClosingTag"),
      percent: commissionRates.closingOfGross,
      title: t("commissionClosingTitle"),
      description: t("commissionClosingText"),
      amount: example.closing.agent,
      stickyClass: "lg:sticky lg:top-36",
    },
    {
      Icon: LuKeyRound,
      tag: t("commissionBothTag"),
      percent: commissionRates.agent,
      title: t("commissionBothTitle"),
      description: t("commissionBothText"),
      amount: example.agentBoth,
      highlight: true,
      stickyClass: "lg:sticky lg:top-44",
    },
  ];

  return (
    <section id="komisi" className="scroll-mt-20 border-y border-blue-100 bg-blue-50/70 py-10 sm:py-16 lg:py-36">
      <div className="container-page grid gap-5 sm:gap-8 lg:grid-cols-12 lg:items-start lg:gap-14">
        {/* Left Pinned Narrative Column */}
        <div className="lg:sticky lg:top-28 lg:col-span-5">
          <p className="text-xs font-bold tracking-[0.2em] text-blue-600 uppercase">
            {t("commissionEyebrow")}
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.75rem,3.8vw,3rem)] leading-[1.12] font-extrabold tracking-tight text-balance text-navy-900 sm:mt-3">
            {t("commissionTitleLead")}{" "}
            <span className="inline-block pb-1 font-accent leading-[1.12] font-medium text-blue-600 italic">
              {t("commissionTitleAccent")}
            </span>
          </h2>

          {/* Kartu Contoh Listing Khusus Desktop (di Mobile Menyatu ke Kartu Gabung) */}
          <div className="bezel-shell mt-7 hidden lg:block">
            <ExampleListingCard />
          </div>

          <p className="mt-4 hidden text-xs text-slate-500 lg:block">{t("commissionDisclaimer")}</p>
        </div>

        {/* Mobile (< lg): 1 Kartu Gabung Utuh — Contoh Rumah + 3 Skenario Sekaligus Tanpa Scroll Horizontal */}
        <div className="bezel-shell lg:hidden">
          <div className="bezel-core overflow-hidden bg-white shadow-card">
            {/* Kartu Contoh Listing Ringkas Menyatu di Bagian Atas */}
            <ExampleListingCard compact />

            {/* 2 Skenario Standar (Listing 20% & Closing 60%) */}
            <ul className="divide-y divide-slate-100">
              {cards
                .filter((card) => !card.highlight)
                .map(({ Icon, percent, title, description, amount }) => (
                  <li key={title} className="px-4 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-extrabold text-navy-950">{title}</h3>
                          <p className="mt-0.5 text-xs leading-snug text-slate-500">{description}</p>
                        </div>
                      </div>
                      <span className="shrink-0 font-display text-xs font-extrabold text-blue-600 tabular-nums">
                        {percent}%
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-3 pl-10.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-blue-100">
                        <div
                          data-commission-bar
                          style={{ width: `${percent}%` }}
                          className="h-full rounded-full bg-blue-600"
                        />
                      </div>
                      <span className="shrink-0 font-display text-base font-extrabold text-navy-950 tabular-nums">
                        {formatRupiah(amount)}
                      </span>
                    </div>
                  </li>
                ))}
            </ul>

            {/* Skenario Maksimal (80%) — Highlight Blok Navy di Dasar Kartu */}
            {cards
              .filter((card) => card.highlight)
              .map(({ Icon, percent, title, description, amount }) => (
                <div key={title} className="p-2.5 pt-1">
                  <div className="rounded-2xl bg-navy-950 p-4 text-white">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-white/12 text-sky-300">
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-extrabold text-white">{title}</h3>
                          <p className="mt-0.5 text-xs leading-snug text-blue-100/85">{description}</p>
                        </div>
                      </div>
                      <span className="shrink-0 font-display text-xs font-extrabold text-sky-300 tabular-nums">
                        {percent}%
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3 pl-10.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                        <div
                          data-commission-bar
                          style={{ width: `${percent}%` }}
                          className="h-full rounded-full bg-sky-300"
                        />
                      </div>
                      <span className="shrink-0 font-display text-lg font-extrabold text-sky-300 tabular-nums">
                        {formatRupiah(amount)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Desktop (>= lg): 3 Kartu GSAP Stacking Deck Vertikal Bertingkat */}
        <ul className="hidden space-y-12 pb-4 lg:col-span-7 lg:block">
          {cards.map(({ Icon, tag, percent, title, description, amount, highlight, stickyClass }) => (
            <li key={title} data-stack-card className={cn(stickyClass, "bezel-shell will-change-transform")}>
              <article
                data-spotlight
                className={cn(
                  "bezel-core relative overflow-hidden p-8",
                  highlight
                    ? "spotlight-card-dark bg-navy-900 text-white shadow-popover"
                    : "spotlight-card bg-white text-navy-900 shadow-card",
                )}
              >
                {highlight && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -top-16 -right-16 size-52 rounded-full bg-sky-400/20 blur-3xl"
                  />
                )}
                <div className="relative">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "grid size-10 place-items-center rounded-xl",
                          highlight ? "bg-white/15 text-sky-300" : "bg-blue-50 text-blue-700",
                        )}
                      >
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-bold",
                          highlight ? "bg-white/15 text-sky-300" : "bg-blue-50 text-blue-700",
                        )}
                      >
                        {tag}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight">{title}</h3>
                  <p
                    className={cn(
                      "mt-1.5 text-base leading-relaxed",
                      highlight ? "text-blue-100" : "text-slate-600",
                    )}
                  >
                    {description}
                  </p>

                  {/* Animated Visual Proportion Bar + Direct Amount */}
                  <div
                    className={cn("mt-6 border-t pt-5", highlight ? "border-white/15" : "border-slate-100")}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={cn(
                          "text-xs font-semibold",
                          highlight ? "text-blue-200" : "text-slate-500",
                        )}
                      >
                        {t("commissionEstimateNote")}
                      </span>
                      <span
                        className={cn(
                          "font-display text-xs font-extrabold tabular-nums",
                          highlight ? "text-sky-300" : "text-blue-600",
                        )}
                      >
                        {percent}%
                      </span>
                    </div>
                    <div
                      className={cn(
                        "mt-2 h-2.5 w-full overflow-hidden rounded-full",
                        highlight ? "bg-white/15" : "bg-blue-100",
                      )}
                    >
                      <div
                        data-commission-bar
                        style={{ width: `${percent}%` }}
                        className={cn("h-full rounded-full", highlight ? "bg-sky-300" : "bg-blue-600")}
                      />
                    </div>
                    <p
                      className={cn(
                        "mt-4 font-display text-3xl font-extrabold tracking-tight tabular-nums",
                        highlight ? "text-sky-300" : "text-navy-900",
                      )}
                    >
                      {formatRupiah(amount)}
                    </p>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** B9: simulator komisi visual interaktif. Hasil berasal dari backend (satu sumber rumus). */
async function SimulatorSection() {
  const t = await getTranslations("landing");
  return (
    <section id="simulator" className="scroll-mt-20 bg-white py-10 sm:py-16 lg:py-32">
      <div className="container-page space-y-6 sm:space-y-10">
        <SectionHeading
          lead={t("simulatorTitleLead")}
          accent={t("simulatorTitleAccent")}
        />
        <SimulatorSectionCommissionSimulator />
      </div>
    </section>
  );
}

/** Konten wajib 3 (A3, MP-50): Jaringan Leader — diagram hierarki + kartu reward leader (tanpa memotong komisi member). */
async function NetworkSection() {
  const t = await getTranslations("landing");
  const noCutBadge = (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-blue-700">
      <LuBadgeCheck className="size-3.5" aria-hidden />
      {t("networkNoCut")}
    </span>
  );

  return (
    <section id="jaringan" className="scroll-mt-20 border-t border-slate-200 bg-white py-10 sm:py-16 lg:py-32">
      <div className="container-page">
        <div data-network-heading>
          <SectionHeading
            lead={t("networkTitleLead")}
            accent={t("networkTitleAccent")}
            intro={t("networkIntro")}
          />
        </div>

        <div className="mt-7 grid gap-5 sm:mt-10 lg:grid-cols-12 lg:gap-8">
          {/* Diagram hierarki: Leader Anda -> Anda -> Member langsung */}
          <div className="bezel-shell lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
            <div className="bezel-core bg-white p-4 shadow-card sm:p-6">
              <p className="text-[11px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                {t("networkDiagramLabel")}
              </p>

              <div
                data-network-source
                className="mt-3 flex items-center gap-3 rounded-2xl bg-navy-900 px-3.5 py-3 text-white sm:px-4 sm:py-3.5"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/15 text-sky-300">
                  <LuGraduationCap className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-extrabold sm:text-base">{t("networkLeaderTitle")}</p>
                  <p className="text-xs text-blue-200">{t("networkLeaderText")}</p>
                </div>
              </div>

              <div aria-hidden className="flex justify-center">
                <svg viewBox="0 0 20 28" className="h-7 w-5" fill="none">
                  <path
                    data-network-branch
                    d="M10 0 V28"
                    stroke="#0B6BEA"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div
                data-network-card
                className="rounded-2xl border-2 border-blue-600 bg-blue-50/70 px-3.5 py-3 sm:px-4 sm:py-3.5"
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-blue-600 text-white">
                    <LuUser className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-display text-sm font-extrabold text-navy-900 sm:text-base">
                      {t("networkYouTitle")}
                      <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
                        {t("networkYouTag")}
                      </span>
                    </p>
                    <p className="text-xs leading-snug text-slate-600">{t("networkYouText")}</p>
                  </div>
                </div>
              </div>

              <div aria-hidden className="flex justify-center">
                <svg viewBox="0 0 300 36" className="h-8 w-full max-w-[300px] sm:h-9" fill="none">
                  <path data-network-branch d="M150 0 V36" stroke="#3FC1F5" strokeWidth="2" strokeLinecap="round" />
                  <path
                    data-network-branch
                    d="M150 0 V12 Q150 18 142 18 H53 Q45 18 45 26 V36"
                    stroke="#3FC1F5"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    data-network-branch
                    d="M150 0 V12 Q150 18 158 18 H247 Q255 18 255 26 V36"
                    stroke="#3FC1F5"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <ul className="grid grid-cols-3 gap-2 sm:gap-3">
                {[1, 2, 3].map((n) => (
                  <li
                    key={n}
                    data-network-card
                    className="flex flex-col items-center gap-1.5 rounded-xl border border-blue-100 bg-blue-50/70 px-2 py-3 text-center"
                  >
                    <span className="grid size-8 place-items-center rounded-full bg-white text-blue-700 shadow-card">
                      <LuUser className="size-4" aria-hidden />
                    </span>
                    <span className="text-[11px] font-bold text-navy-900 sm:text-xs">
                      {t("networkMemberLabel")} {n}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="mt-4 flex items-start gap-2 text-xs leading-snug text-slate-500">
                <LuUsers className="mt-0.5 size-3.5 shrink-0 text-blue-600" aria-hidden />
                {t("networkDiagramNote")}
              </p>
            </div>
          </div>

          {/* Reward leader */}
          <div className="grid content-start gap-4 lg:col-span-7">
            <article
              data-network-card
              data-spotlight
              className="spotlight-card rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2.5">
                  <span className="grid size-9 place-items-center rounded-xl bg-white text-blue-700 shadow-card">
                    <LuShare2 className="size-4.5" aria-hidden />
                  </span>
                  <span className="font-display text-sm font-extrabold text-navy-900 sm:text-base">
                    {t("networkReferralTag")}
                  </span>
                </span>
                {noCutBadge}
              </div>
              <p className="mt-4 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {t("networkReferralPrefix")}
              </p>
              <p
                data-network-count={commissionExample.leaderReferralMax}
                className="font-display text-3xl font-extrabold tracking-tight text-navy-900 tabular-nums sm:text-4xl"
              >
                {formatRupiah(commissionExample.leaderReferralMax)}
              </p>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                {t("networkReferralText", {
                  amount: formatRupiah(commissionExample.leaderReferralMax),
                  percent: commissionRates.referralOfAgentLabel,
                })}
              </p>
            </article>

            <article
              data-network-card
              data-spotlight
              className="spotlight-card rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2.5">
                  <span className="grid size-9 place-items-center rounded-xl bg-white text-blue-700 shadow-card">
                    <LuTrendingUp className="size-4.5" aria-hidden />
                  </span>
                  <span className="font-display text-sm font-extrabold text-navy-900 sm:text-base">
                    {t("networkSharingTag")}
                  </span>
                </span>
                {noCutBadge}
              </div>
              <p className="mt-4 font-display text-3xl font-extrabold tracking-tight text-navy-900 tabular-nums sm:text-4xl">
                {t("networkSharingValue", { percent: commissionRates.sharing })}
              </p>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">{t("networkSharingText")}</p>

              <div data-network-threshold className="mt-4 rounded-xl bg-white/80 px-3.5 py-2.5 text-xs sm:px-4 sm:py-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
                  <span className="font-semibold text-slate-600">{t("networkThresholdLabel")}</span>
                  <span className="font-display font-extrabold text-navy-900 tabular-nums">
                    {t("networkThresholdValue", { threshold: formatRupiah(sharingThreshold) })}
                  </span>
                </div>
                <div aria-hidden className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    data-network-threshold-bar
                    className="h-full w-full origin-left rounded-full bg-linear-to-r from-blue-600 to-sky-300 will-change-transform"
                  />
                </div>
              </div>
            </article>

            <div
              data-network-card
              className="rounded-2xl bg-navy-900 px-4 py-4 text-white shadow-popover sm:px-6 sm:py-5"
            >
              <p className="font-display text-lg font-extrabold tracking-tight text-sky-300 sm:text-xl">
                {t("networkSummaryTitle", {
                  referral: commissionRates.referralOfAgentLabel,
                  sharing: commissionRates.sharing,
                })}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-blue-100">{t("networkSummaryText")}</p>
              <p className="mt-3 border-t border-white/15 pt-3 text-xs text-blue-200">{t("networkTerms")}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Konten wajib 4 (A3): 6 fasilitas management fee dengan Horizontal Expanding Accordion. */
async function FacilitiesSection() {
  const t = await getTranslations("landing");
  return (
    <section id="fasilitas" className="scroll-mt-20 border-y border-blue-100 bg-blue-50/70 py-10 sm:py-16 lg:py-32">
      <div className="container-page">
        <SectionHeading
          lead={t("facilitiesTitleLead")}
          accent={t("facilitiesTitleAccent")}
        />
        <FacilitiesAccordion />
      </div>
    </section>
  );
}

const registerStepKeys = ["registerStep1", "registerStep2", "registerStep3"] as const;

/** Konten wajib 5 (A3/A4): Banner biru lebar berlatar gambar samar, gelombang geometris, CTA WhatsApp, & visual miring dinamis. */
async function RegisterSection({ registerHref }: { registerHref: string }) {
  const t = await getTranslations("landing");
  return (
    <section id="daftar" className="scroll-mt-20 bg-white py-10 sm:py-16 lg:py-24">
      <div className="container-page">
        <div className="bezel-shell">
          <div className="bezel-core relative isolate overflow-hidden bg-linear-to-r from-[#061A4D] via-[#0B5ED7] to-[#0A2A7A] text-white shadow-popover">
            {/* Lapisan 1: Gambar properti samar sebagai tekstur kedalaman */}
            <Image
              src="/images/agent-hero.webp"
              alt=""
              fill
              sizes="100vw"
              className="-z-20 object-cover object-center opacity-20 mix-blend-luminosity"
            />
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-linear-to-r from-[#061A4D]/92 via-[#0B5ED7]/65 to-[#061A4D]/82"
            />

            {/* Lapisan 2: Lengkungan geometris semi-transparan menyapu banner */}
            <svg
              aria-hidden
              viewBox="0 0 1200 480"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 -z-10 size-full"
            >
              <path
                d="M 380 0 C 560 120, 560 360, 320 480 L 1200 480 L 1200 0 Z"
                fill="rgba(255,255,255,0.06)"
              />
              <path
                d="M 520 0 C 700 130, 690 360, 470 480 L 1200 480 L 1200 0 Z"
                fill="rgba(94,207,255,0.08)"
              />
            </svg>

            <div className="relative z-10 grid items-center gap-6 lg:grid-cols-12 lg:gap-6">
              {/* Sisi Kiri: Tipografi Editorial Rapi + 3 Langkah Teks Bersih + CTA WhatsApp */}
              <div className="p-5 sm:p-10 lg:col-span-6 lg:py-14 lg:pr-6 lg:pl-14">
                <p className="text-[11px] font-bold tracking-[0.14em] text-sky-300 uppercase sm:text-xs">
                  {t("registerEyebrow")}
                </p>

                <h2 className="mt-2.5 max-w-[15ch] font-display text-[clamp(1.75rem,6.5vw,3.15rem)] leading-[1.08] font-extrabold tracking-tight text-balance text-white sm:mt-3">
                  {t("registerTitleLead")}{" "}
                  <span className="font-accent font-medium text-sky-200 italic">
                    {t("registerTitleAccent")}
                  </span>
                </h2>

                {/* Strip 2 Foto Rumah Ringkas Khusus Mobile (< lg) */}
                <div aria-hidden className="mt-4 grid grid-cols-2 gap-2.5 lg:hidden">
                  <div className="relative h-24 overflow-hidden rounded-2xl border border-white/25 bg-navy-900">
                    <Image
                      src="/images/cta/cta-house-1.webp"
                      alt=""
                      fill
                      sizes="45vw"
                      className="object-cover object-center"
                    />
                  </div>
                  <div className="relative h-24 overflow-hidden rounded-2xl border border-sky-300/35 bg-navy-900">
                    <Image
                      src="/images/cta/cta-house-2.webp"
                      alt=""
                      fill
                      sizes="45vw"
                      className="object-cover object-center"
                    />
                  </div>
                </div>

                {/* 3 Langkah Daftar Ringkas (Teks Polos Rapi Tanpa Gelembung/Card) */}
                <ol className="mt-4 space-y-1.5 text-sm font-medium text-white/95 sm:mt-6 sm:space-y-2">
                  {registerStepKeys.map((key, index) => (
                    <li
                      key={key}
                      data-register-step
                      className="flex items-baseline gap-3"
                    >
                      <span className="font-display text-xs font-extrabold text-sky-300 tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{t(key)}</span>
                    </li>
                  ))}
                </ol>

                <div className="mt-5 sm:mt-8">
                  <IslandRegisterButton href={registerHref} label={t("registerCta")} fullWidth={false} />
                </div>
              </div>

              {/* Sisi Kanan: Dynamic Angled House Showcase Cards (WebP + GSAP Parallax) */}
              <div
                aria-hidden
                className="relative hidden min-h-[22rem] overflow-hidden lg:col-span-6 lg:block lg:min-h-[25rem]"
              >
                {/* Kartu Miring Depan (Atas-Tengah) */}
                <div
                  data-cta-tilt-a
                  className="absolute -top-6 left-10 h-64 w-52 -rotate-12 overflow-hidden rounded-3xl border-2 border-white/25 bg-navy-900 shadow-[0_28px_60px_rgba(3,10,28,0.55)] will-change-transform xl:left-16 xl:h-72 xl:w-56"
                >
                  <Image
                    src="/images/cta/cta-house-1.webp"
                    alt=""
                    fill
                    sizes="240px"
                    className="object-cover object-center"
                  />
                </div>

                {/* Kartu Miring Belakang (Kanan-Bawah) */}
                <div
                  data-cta-tilt-b
                  className="absolute right-8 -bottom-8 h-68 w-56 -rotate-12 overflow-hidden rounded-3xl border-2 border-sky-300/35 bg-navy-900 shadow-[0_28px_60px_rgba(3,10,28,0.6)] will-change-transform xl:right-12 xl:h-76 xl:w-60"
                >
                  <Image
                    src="/images/cta/cta-house-2.webp"
                    alt=""
                    fill
                    sizes="260px"
                    className="object-cover object-center"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Button-in-Button CTA pill (high-end-visual-design §4.B): ikon aksi terbungkus lingkaran tersendiri. */
function IslandRegisterButton({
  href,
  label,
  fullWidth = false,
}: {
  href: string;
  label: string;
  fullWidth?: boolean;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "landing-action group inline-flex min-h-12 max-w-full items-center gap-3 rounded-full bg-sky-300 py-1.5 pr-1.5 pl-4 font-display text-sm font-extrabold text-navy-950 shadow-lg hover:bg-blue-100 focus-visible:outline-white sm:pl-5",
        fullWidth ? "w-full justify-between" : "w-full justify-between sm:w-auto",
      )}
    >
      <span className="inline-flex items-center gap-2.5">
        <FaWhatsapp className="size-4 shrink-0" aria-hidden />
        <span>{label}</span>
      </span>
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-navy-950 text-sky-300 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
        <LuArrowUpRight className="size-4" aria-hidden />
      </span>
    </a>
  );
}

interface SectionHeadingProps {
  lead: string;
  accent: string;
  intro?: string;
  className?: string;
}

/** Judul seksi landing (DESIGN.md §0): Plus Jakarta Sans 800 + aksen Playfair Display italic. */
function SectionHeading({ lead, accent, intro, className }: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <h2 className="font-display text-[clamp(1.85rem,3.8vw,3rem)] leading-[1.12] font-extrabold tracking-tight text-balance text-navy-900">
        {lead}{" "}
        <span className="inline-block pb-1 font-accent leading-[1.12] font-medium text-blue-600 italic">
          {accent}
        </span>
      </h2>
      {intro ? <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600">{intro}</p> : null}
    </div>
  );
}

const socialIcons: Record<string, IconType> = {
  TikTok: FaTiktok,
  Instagram: FaInstagram,
  Facebook: FaFacebookF,
};

const linkClass =
  "inline-block py-0.5 text-sm text-slate-300 transition-all duration-200 hover:translate-x-0.5 hover:text-white";

/** Tautan ke katalog di website publik (host berbeda, jadi tautan absolut dengan prefix bahasa). */
function webUrl(path: string, query?: Record<string, string>) {
  const qs = query ? `?${new URLSearchParams(query).toString()}` : "";
  return `${site.webUrl}/${site.webLocale}${path}${qs}`;
}

/** Footer landing agen: mega footer website utama (WEB-G-02) + 2-Zone Grid + Parallax Reveal + Oversized Wordmark. */
async function LandingFooter() {
  const t = await getTranslations("landing");
  const year = new Date().getFullYear();
  return (
    <footer
      data-parallax-footer
      className="relative z-0 w-full overflow-hidden bg-[#07132B] pt-10 pb-5 text-slate-300 sm:pt-16 sm:pb-6 lg:pt-20 lg:pb-8"
    >
      {/* Subtle luminous top hairline separating main curtain from dark footer */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-sky-300/30 to-transparent"
      />

      <div
        data-footer-parallax
        className="container-page will-change-transform"
      >
        {/* 2-Zone Balanced Grid: Left Brand/Contact (5 cols) + Right 3 Evenly Distributed Link Columns (7 cols) */}
        <div className="grid gap-y-6 border-b border-white/10 pb-8 sm:gap-y-12 sm:pb-12 lg:grid-cols-12 lg:items-start lg:gap-x-10">
          {/* Zona Kiri: Profil Perusahaan & Kontak */}
          <div className="lg:col-span-5">
            <div className="flex items-center">
              <Logo variant="white" className="h-11 sm:h-12" />
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300/90">
              {t("footerTagline")}
            </p>

            <address className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm text-slate-300 not-italic">
              <p className="flex items-start gap-3">
                <LuMapPin className="mt-0.5 size-4 shrink-0 text-sky-400" aria-hidden />
                <a
                  href={site.contact.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="max-w-sm leading-relaxed transition-colors hover:text-white"
                >
                  {site.contact.address}
                </a>
              </p>
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <FaPhone className="size-3.5 shrink-0 text-sky-400" aria-hidden />
                <a href={site.contact.phoneHref} className="transition-colors hover:text-white">
                  {site.contact.phone}
                </a>
                <span className="text-slate-500">/</span>
                <a
                  href={`https://wa.me/${site.contact.whatsappAdmin}`}
                  className="transition-colors hover:text-white"
                >
                  {site.contact.whatsappDisplay}
                </a>
              </p>
              <p className="flex items-center gap-3">
                <FaEnvelope className="size-3.5 shrink-0 text-sky-400" aria-hidden />
                <a href={`mailto:${site.contact.email}`} className="transition-colors hover:text-white">
                  {site.contact.email}
                </a>
              </p>
            </address>
          </div>

          {/* Zona Kanan: Accordion Ringkas di Mobile (< sm) -> 3 Kolom Tautan Rata di sm+/lg+ */}
          <div className="divide-y divide-white/10 sm:grid sm:grid-cols-3 sm:gap-x-8 sm:gap-y-10 sm:divide-y-0 lg:col-span-7 lg:pl-8">
            <FooterColumn title={t("footerPropertyTypes")}>
              {footerPropertyLinks.map((l) => (
                <li key={l.label}>
                  <a href={webUrl("/properties", l.query)} className={linkClass}>
                    {t(l.label)}
                  </a>
                </li>
              ))}
            </FooterColumn>

            <FooterColumn title={t("footerPopularAreas", { city: serviceCity.shortName })}>
              {popularDistricts.map((d) => (
                <li key={d}>
                  <a href={webUrl("/properties", { q: d })} className={linkClass}>
                    {d}
                  </a>
                </li>
              ))}
            </FooterColumn>

            <FooterColumn title={t("footerCompany")}>
              <li>
                <a href={webUrl("")} className={linkClass}>
                  {t("footerHome")}
                </a>
              </li>
              <li>
                <a href={webUrl("/properties")} className={linkClass}>
                  {t("footerProperties")}
                </a>
              </li>
              <li>
                <a href="#atas" className={linkClass}>
                  {t("footerAgentProgram")}
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${site.contact.whatsappAdmin}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {t("footerContactOffice")}
                </a>
              </li>
              <li>
                <a href="/login" className={linkClass}>
                  {t("footerLogin")}
                </a>
              </li>
            </FooterColumn>
          </div>
        </div>

        {/* Bottom Utility Row: Copyright (Left) + Official Social Icons (Right) */}
        <div className="flex flex-col-reverse items-center justify-between gap-4 pt-7 sm:flex-row">
          <p className="text-center text-xs text-slate-400 sm:text-left sm:text-sm">
            {t("footerCopyright", { year })}
          </p>

          <div className="flex items-center gap-2.5">
            {site.social.map((s) => {
              const Icon = socialIcons[s.name] ?? LuBriefcase;
              return (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("footerSocial", { name: s.name })}
                  className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-sky-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300/40 hover:bg-blue-600 hover:text-white"
                >
                  <Icon className="size-4" aria-hidden />
                </a>
              );
            })}
          </div>
        </div>
      </div>

      {/* Oversized Footer Typography */}
      <div
        aria-hidden="true"
        data-footer-wordmark
        className="pointer-events-none mt-8 w-full overflow-hidden px-2 pb-16 text-center select-none will-change-transform sm:mt-10 lg:pb-2"
      >
        <span className="block bg-linear-to-b from-white/22 via-sky-300/14 to-sky-400/[0.02] bg-clip-text font-display text-[clamp(3.1rem,14.8vw,13rem)] leading-[0.86] font-extrabold tracking-[-0.04em] text-transparent uppercase">
          {t("footerBrandWordmark")}
        </span>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      {/* Mobile (< sm): Progressive disclosure accordion */}
      <details className="group sm:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-display text-xs font-extrabold tracking-[0.14em] text-sky-300 uppercase [&::-webkit-details-marker]:hidden">
          <span>{title}</span>
          <LuChevronDown
            className="size-4 shrink-0 text-sky-300/80 transition-transform duration-200 group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <ul className="space-y-1.5 pt-1 pb-3.5">{children}</ul>
      </details>

      {/* Tablet & Desktop (sm+): Kolom terbuka normal */}
      <div className="hidden sm:block">
        <h3 className="mb-4 font-display text-xs font-extrabold tracking-[0.14em] text-sky-300 uppercase">
          {title}
        </h3>
        <ul className="space-y-2">{children}</ul>
      </div>
    </div>
  );
}

/** Logo MasterPro. Varian `color` memakai Maspro-03 (header terang), `white` untuk latar gelap (DESIGN.md §1.2). */
function Logo({
  variant = "color",
  className,
  priority,
}: {
  variant?: "color" | "white";
  className?: string;
  priority?: boolean;
}) {
  const isWhite = variant === "white";
  return (
    <Image
      src={isWhite ? site.logoWhite : site.logo}
      alt={site.name}
      width={isWhite ? 1640 : 1048}
      height={isWhite ? 500 : 863}
      priority={priority}
      sizes="(max-width: 640px) 140px, 180px"
      className={cn(
        isWhite ? "h-11 w-auto object-contain sm:h-12" : "h-12 w-auto object-contain sm:h-14",
        className,
      )}
    />
  );
}
