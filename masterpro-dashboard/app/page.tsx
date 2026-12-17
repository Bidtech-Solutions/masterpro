import { FaEnvelope, FaPhone, FaCircleUser, FaUser } from "react-icons/fa6";
import {
  LuBadgeCheck,
  LuBriefcase,
  LuCamera,
  LuCircleUserRound,
  LuClipboardList,
  LuGraduationCap,
  LuHandshake,
  LuKeyRound,
  LuLandmark,
  LuMapPin,
  LuMenu,
  LuNetwork,
  LuCirclePlay,
  LuRocket,
  LuScrollText,
  LuShare2,
  LuThumbsUp,
  LuTrendingUp,
  LuUserRoundPlus,
} from "react-icons/lu";
import { type IconType } from "react-icons";

import {
  commissionExample,
  commissionRates,
  facilityKeys,
  footerPropertyLinks,
  popularDistricts,
  serviceCity,
  sharingThreshold,
  site,
} from "@/lib/config";
import { cn, formatRupiah, whatsappUrl } from "@/lib/utils";

import { type Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import Image from "next/image";
import { type ReactNode } from "react";
import { LandingReveal, SimulatorSectionCommissionSimulator } from "./page-client";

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

/** Landing page program agen (PRD §6.7: A3 konten wajib + A4 CTA WhatsApp). Simulator komisi (B9) memanggil API backend. */
export default async function LandingPage() {
  const [t, messages] = await Promise.all([getTranslations("landing"), getMessages()]);
  return (
    <NextIntlClientProvider locale="id" messages={{ landing: messages.landing }}>
      <div className="relative">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }}
        />
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:shadow-popover"
        >
          {t("skipToContent")}
        </a>
        <LandingHeader />
        <main id="konten">
          <LandingReveal />
          <Hero />
          <ProgramSection />
          <CommissionSection />
          <SimulatorSection />
          <NetworkSection />
          <FacilitiesSection />
          <RegisterSection />
        </main>
        <LandingFooter />
      </div>
    </NextIntlClientProvider>
  );
}

async function CommissionSection() {
  const t = await getTranslations("landing");
  const example = commissionExample;
  const cards = [
    {
      Icon: LuClipboardList,
      title: t("commissionListingTitle"),
      description: t("commissionListingText", { percent: commissionRates.listingOfGross }),
      amount: example.listing.agent,
    },
    {
      Icon: LuHandshake,
      title: t("commissionClosingTitle"),
      description: t("commissionClosingText", { percent: commissionRates.closingOfGross }),
      amount: example.closing.agent,
    },
    {
      Icon: LuKeyRound,
      title: t("commissionBothTitle"),
      description: t("commissionBothText", { percent: commissionRates.agent }),
      amount: example.agentBoth,
      highlight: true,
    },
  ];
  return (
    <section id="komisi" className="scroll-mt-6 border-y border-blue-100 bg-blue-50/70 py-14 lg:py-18">
      <div className="container-page" data-landing-reveal>
        <SectionHeading
          title={t("commissionTitle")}
          intro={t("commissionIntro", { gross: commissionRates.gross, agent: commissionRates.agent })}
        />
        <ul className="mt-7 grid gap-4 md:grid-cols-3 lg:gap-5">
          {cards.map(({ Icon, title, description, amount, highlight }) => (
            <li
              key={title}
              className={cn(
                "flex flex-col rounded-lg border p-5 sm:p-6",
                highlight
                  ? "border-navy-800 bg-navy-900 text-white"
                  : "border-blue-100 bg-white text-navy-900 shadow-card",
              )}
            >
              <span
                className={cn(
                  "grid size-11 place-items-center rounded-md",
                  highlight ? "bg-white/15 text-sky-300" : "bg-blue-50 text-blue-700",
                )}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-h3 font-extrabold">{title}</h3>
              <p className={cn("mt-2 flex-1 text-base", highlight ? "text-blue-100" : "text-slate-600")}>
                {description}
              </p>
              <p
                className={cn(
                  "mt-5 border-t pt-4 font-display text-price-lg font-extrabold tracking-tight tabular-nums",
                  highlight ? "border-white/20 text-sky-300" : "border-blue-100 text-blue-700",
                )}
              >
                {formatRupiah(amount)}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-5 max-w-4xl text-sm leading-relaxed text-slate-600">{t("commissionDisclaimer")}</p>
      </div>
    </section>
  );
}

interface Props {
  title: string;
  intro?: string;
  className?: string;
}

/** Judul seksi landing: h2 + paragraf pengantar. */
function SectionHeading({ title, intro, className }: Props) {
  return (
    <div className={cn("max-w-3xl", className)}>
      <h2 className="font-display text-[clamp(1.75rem,4vw,2.7rem)] leading-[1.15] font-extrabold tracking-tight text-balance text-navy-900">
        {title}
      </h2>
      {intro ? (
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">{intro}</p>
      ) : null}
    </div>
  );
}

const icons: Record<(typeof facilityKeys)[number], IconType> = {
  notary: LuScrollText,
  banking: LuLandmark,
  transaction: LuHandshake,
  license: LuBadgeCheck,
  training: LuGraduationCap,
  connections: LuNetwork,
};

const titles = {
  notary: "facilityNotaryTitle",
  banking: "facilityBankingTitle",
  transaction: "facilityTransactionTitle",
  license: "facilityLicenseTitle",
  training: "facilityTrainingTitle",
  connections: "facilityConnectionsTitle",
} as const;

const texts = {
  notary: "facilityNotaryText",
  banking: "facilityBankingText",
  transaction: "facilityTransactionText",
  license: "facilityLicenseText",
  training: "facilityTrainingText",
  connections: "facilityConnectionsText",
} as const;

/** Konten wajib 4 (A3): fasilitas dari management fee (notaris, perbankan, proses jual beli, lisensi, training, koneksi). */
async function FacilitiesSection() {
  const t = await getTranslations("landing");
  return (
    <section id="fasilitas" className="scroll-mt-6 border-y border-blue-100 bg-blue-50/70 py-14 lg:py-18">
      <div className="container-page" data-landing-reveal>
        <SectionHeading title={t("facilitiesTitle")} intro={t("facilitiesIntro")} />
        <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {facilityKeys.map((key) => {
            const Icon = icons[key];
            return (
              <li key={key} className="flex gap-4 rounded-lg border border-blue-100 bg-white p-5">
                <Icon className="mt-1 size-5 shrink-0 text-blue-700" aria-hidden />
                <div>
                  <h3 className="font-display font-bold text-navy-900">{t(titles[key])}</h3>
                  <p className="mt-1 text-base text-slate-600">{t(texts[key])}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

const registrationDetails = [
  { label: "heroRegistrationName", Icon: LuCircleUserRound },
  { label: "heroRegistrationCity", Icon: LuMapPin },
  { label: "heroRegistrationSponsor", Icon: LuUserRoundPlus },
] as const;

async function Hero() {
  const t = await getTranslations("landing");
  return (
    <section id="atas" className="relative isolate overflow-hidden bg-navy-950 text-white">
      <Image
        src="/images/agent-hero.webp"
        alt=""
        fill
        preload
        sizes="100vw"
        className="object-cover object-[60%_center] lg:object-[center_52%]"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-r from-navy-950/95 via-navy-950/60 to-navy-950/15"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-b from-navy-950/80 via-transparent to-navy-950/35"
      />

      <div className="relative container-page grid gap-9 pt-28 pb-10 sm:pt-32 sm:pb-14 lg:min-h-[36.5rem] lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)] lg:items-center lg:gap-14">
        <div data-landing-intro="copy">
          <p className="flex w-fit items-center gap-2 rounded-full border border-sky-300/25 bg-navy-900/70 px-3.5 py-1.5 text-sm font-semibold text-blue-100">
            <LuMapPin className="size-4 shrink-0 text-sky-300" aria-hidden />
            {t("heroEyebrow")}
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.125rem,9vw,3.25rem)] leading-[1.06] font-extrabold tracking-[-0.045em] sm:text-[clamp(3.25rem,5.8vw,4.6rem)]">
            {t("heroTitleLead")} <span className="block text-sky-300">{t("heroTitleAccent")}</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-100 sm:text-lg">
            {t("heroSubtitle")}
          </p>
          <a
            href="#program"
            className="landing-action mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-sky-300 px-6 text-sm font-bold text-navy-950 hover:bg-blue-100 focus-visible:outline-white"
          >
            {t("heroExploreProgram")}
          </a>
        </div>

        <aside
          aria-labelledby="hero-registration-heading"
          data-landing-intro="card"
          className="rounded-xl bg-white p-5 text-navy-950 shadow-popover sm:p-7"
        >
          <h2
            id="hero-registration-heading"
            className="font-display text-2xl leading-tight font-extrabold tracking-tight"
          >
            {t("heroRegistrationTitle")}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-slate-600">{t("heroRegistrationText")}</p>
          <ul className="mt-4 divide-y divide-slate-200 rounded-lg bg-blue-50 px-4">
            {registrationDetails.map(({ label, Icon }) => (
              <li
                key={label}
                className="flex min-h-11 items-center gap-3 py-2 text-sm font-semibold text-navy-900"
              >
                <Icon className="size-4 shrink-0 text-blue-700" aria-hidden />
                {t(label)}
              </li>
            ))}
          </ul>
          <RegisterLink
            icon
            className="mt-5 min-h-12 w-full rounded-full bg-blue-700 px-4 py-3 text-sm text-white hover:bg-navy-800"
          >
            {t("heroCtaRegister")}
          </RegisterLink>
        </aside>
      </div>
    </section>
  );
}

interface RegisterLinkProps {
  children: ReactNode;
  className?: string;
  /** Tampilkan ikon WhatsApp di depan teks. */
  icon?: boolean;
}

/**
 * Tautan Daftar → WhatsApp admin dengan pesan template terisi (A4, PRD §7.6):
 * "Halo Admin MasterPro, saya ingin mendaftar menjadi agen. Nama: … Domisili: … Sponsor (jika ada): …".
 * Nomor admin dari `lib/config.ts` ([KONFIRMASI KLIEN]).
 */
async function RegisterLink({ children, className, icon = false }: RegisterLinkProps) {
  const t = await getTranslations("landing");
  return (
    <a
      href={whatsappUrl(site.contact.whatsappAdmin, t("whatsappMessage"))}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "landing-action inline-flex items-center justify-center gap-2 rounded-md font-display font-bold",
        className,
      )}
    >
      {icon ? <FaPhone className="size-5" aria-hidden /> : null}
      {children}
    </a>
  );
}

const socialIcons: Record<string, IconType> = {
  Instagram: LuCamera,
  Facebook: LuThumbsUp,
  LinkedIn: LuBriefcase,
  YouTube: LuCirclePlay,
};

const linkClass = "text-slate-300 text-sm hover:text-white transition-colors";

/** Tautan ke katalog di website publik (host berbeda, jadi tautan absolut dengan prefix bahasa). */
function webUrl(path: string, query?: Record<string, string>) {
  const qs = query ? `?${new URLSearchParams(query).toString()}` : "";
  return `${site.webUrl}/${site.webLocale}${path}${qs}`;
}

/** Footer landing agen: tampilan dan isi mengikuti mega footer website utama (WEB-G-02). */
async function LandingFooter() {
  const t = await getTranslations("landing");
  const year = new Date().getFullYear();
  return (
    <footer className="w-full border-t border-[#0F1E36] bg-[#07132B] pt-16 pb-12 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 border-b border-[#0F1E36] pb-12 lg:grid-cols-12 lg:gap-10">
          {/* Kolom 1: Profil Perusahaan & Kontak */}
          <div className="col-span-2 space-y-4 lg:col-span-4">
            <div className="flex items-center gap-2">
              <Logo variant="white" className="h-11 sm:h-12" />
            </div>
            <p className="max-w-sm pr-4 text-sm leading-relaxed text-slate-300">{t("footerTagline")}</p>

            <address className="space-y-2.5 pt-2 text-sm text-slate-300 not-italic">
              <p className="flex items-start gap-2.5">
                <LuMapPin className="mt-0.5 size-4 shrink-0 text-blue-500" aria-hidden />
                <a
                  href={site.contact.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-white"
                >
                  {site.contact.address}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <FaPhone className="size-4 shrink-0 text-blue-500" aria-hidden />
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
              <p className="flex items-center gap-2.5">
                <FaEnvelope className="size-4 shrink-0 text-blue-500" aria-hidden />
                <a href={`mailto:${site.contact.email}`} className="transition-colors hover:text-white">
                  {site.contact.email}
                </a>
              </p>
            </address>

            <div className="flex items-center gap-2.5 pt-2">
              {site.social.map((s) => {
                const Icon = socialIcons[s.name] ?? LuBriefcase;
                return (
                  <a
                    key={s.name}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("footerSocial", { name: s.name })}
                    className="flex size-9 items-center justify-center rounded-full bg-[#0F1E36] text-blue-400 transition-colors hover:bg-blue-600 hover:text-white"
                  >
                    <Icon className="size-4" aria-hidden />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Kolom 2: Tipe Properti */}
          <div className="lg:col-span-3">
            <FooterColumn title={t("footerPropertyTypes")}>
              {footerPropertyLinks.map((l) => (
                <li key={l.label}>
                  <a href={webUrl("/properties", l.query)} className={linkClass}>
                    {t(l.label)}
                  </a>
                </li>
              ))}
            </FooterColumn>
          </div>

          {/* Kolom 3: Area Populer */}
          <div className="lg:col-span-2">
            <FooterColumn title={t("footerPopularAreas", { city: serviceCity.shortName })}>
              {popularDistricts.map((d) => (
                <li key={d}>
                  <a href={webUrl("/properties", { q: d })} className={linkClass}>
                    {d}
                  </a>
                </li>
              ))}
            </FooterColumn>
          </div>

          {/* Kolom 4: Perusahaan */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-3">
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

        <p className="pt-8 text-center text-xs text-slate-400 sm:text-left sm:text-sm">
          {t("footerCopyright", { year })}
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-4 text-base font-bold text-white">{title}</h3>
      <ul className="space-y-2.5">{children}</ul>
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

const links = [
  { href: "#program", key: "navProgram" },
  { href: "#komisi", key: "navCommission" },
  { href: "#jaringan", key: "navNetwork" },
  { href: "#fasilitas", key: "navFacilities" },
] as const;

async function LandingHeader() {
  const t = await getTranslations("landing");
  return (
    <header className="absolute inset-x-0 top-0 z-20 text-white">
      <div className="container-page">
        <div className="relative flex h-[4.5rem] items-center justify-between gap-3 border-b border-white/20 sm:h-20">
          <a href="#atas" className="shrink-0 rounded-sm focus-visible:outline-white">
            <Logo variant="white" priority className="h-9 sm:h-11" />
          </a>
          <nav className="hidden lg:block" aria-label={t("navLabel")}>
            <ul className="flex items-center gap-7 xl:gap-9">
              {links.map(({ href, key }) => (
                <li key={href}>
                  <a
                    href={href}
                    className="rounded-sm text-sm font-semibold hover:text-sky-300 focus-visible:outline-white"
                  >
                    {t(key)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-2">
            <a
              href="/login"
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/35 px-3.5 text-sm font-bold text-white transition-colors hover:bg-white/15 focus-visible:outline-white sm:px-5 lg:min-h-11"
            >
              <FaCircleUser className="size-4 shrink-0" aria-hidden />
              {t("navLogin")}
            </a>
            <details className="lg:hidden">
              <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full border border-white/35 hover:bg-white/15 focus-visible:outline-white [&::-webkit-details-marker]:hidden">
                <LuMenu className="size-5" aria-hidden />
                <span className="sr-only">{t("navMenu")}</span>
              </summary>
              <nav
                aria-label={t("navLabel")}
                className="absolute top-[calc(100%+0.5rem)] right-0 left-0 rounded-lg border border-slate-200 bg-white p-2 text-navy-900 shadow-popover sm:left-auto sm:w-56"
              >
                <ul>
                  {links.map(({ href, key }) => (
                    <li key={href}>
                      <a
                        href={href}
                        className="block rounded-sm px-4 py-2.5 text-sm font-semibold hover:bg-blue-50"
                      >
                        {t(key)}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </details>
          </div>
        </div>
      </div>
    </header>
  );
}

async function NetworkSection() {
  const t = await getTranslations("landing");
  return (
    <section id="jaringan" className="scroll-mt-6 bg-white py-14 lg:py-18">
      <div className="container-page grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-14" data-landing-reveal>
        <div>
          <SectionHeading title={t("networkTitle")} intro={t("networkIntro")} />
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <article className="rounded-lg border border-blue-100 p-4 sm:p-5">
              <LuShare2 className="size-5 text-blue-700" aria-hidden />
              <h3 className="mt-2 font-display font-extrabold text-navy-900">{t("networkReferralTitle")}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {t("networkReferralText", { percent: commissionRates.referral })}
              </p>
            </article>
            <article className="rounded-lg border border-blue-100 p-4 sm:p-5">
              <LuTrendingUp className="size-5 text-blue-700" aria-hidden />
              <h3 className="mt-2 font-display font-extrabold text-navy-900">{t("networkSharingTitle")}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {t("networkSharingText", {
                  percent: commissionRates.sharing,
                  threshold: formatRupiah(sharingThreshold),
                })}
              </p>
            </article>
          </div>
          <p className="mt-4 rounded-md bg-blue-50 px-4 py-3 text-sm leading-relaxed text-navy-900">
            {t("networkExample", {
              referral: formatRupiah(commissionExample.leaderReferral),
              sharing: formatRupiah(commissionExample.leaderSharing),
            })}
          </p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-blue-50">
          <Image
            src="/images/agent-network.webp"
            alt={t("networkImageAlt")}
            fill
            sizes="(min-width: 1280px) 575px, (min-width: 1024px) 46vw, 100vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}

const items = [
  { key: "programFreelance", Icon: FaUser },
  { key: "programLicense", Icon: LuBadgeCheck },
  { key: "programInhouse", Icon: LuRocket },
] as const;

/** Konten wajib 1 (A3): program agen — freelance di bawah lisensi MasterPro, jalur promosi in-house. */
async function ProgramSection() {
  const t = await getTranslations("landing");
  return (
    <section id="program" className="scroll-mt-6 bg-white py-14 lg:py-18">
      <div className="container-page" data-landing-reveal>
        <SectionHeading title={t("programTitle")} intro={t("programIntro")} />
        <ul className="mt-7 grid gap-4 md:grid-cols-3 lg:gap-5">
          {items.map(({ key, Icon }) => (
            <li key={key} className="rounded-lg border border-blue-100 bg-white p-5 shadow-card sm:p-6">
              <span className="grid size-11 place-items-center rounded-md bg-blue-50 text-blue-700">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-h3 font-extrabold text-navy-900">{t(`${key}Title`)}</h3>
              <p className="mt-2 text-body text-slate-600">{t(`${key}Text`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const steps = ["registerStep1", "registerStep2", "registerStep3"] as const;

/** Konten wajib 5 (A3/A4): ajakan Daftar → WhatsApp admin dengan template pesan terisi. */
async function RegisterSection() {
  const t = await getTranslations("landing");
  return (
    <section id="daftar" className="scroll-mt-6 bg-white py-14 lg:py-18">
      <div className="container-page" data-landing-reveal>
        <div className="relative overflow-hidden rounded-xl bg-navy-900 p-6 text-white sm:p-8 lg:p-11">
          <div
            className="absolute inset-0 bg-linear-to-br from-navy-950 via-navy-900 to-blue-700/70"
            aria-hidden
          />
          <div className="relative z-10 grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="font-display text-[clamp(1.75rem,4vw,2.7rem)] leading-tight font-extrabold tracking-tight">
                {t("registerTitle")}
              </h2>
              <p className="mt-3 max-w-md text-base leading-relaxed text-blue-100">{t("registerText")}</p>
              <RegisterLink
                icon
                className="mt-5 min-h-12 rounded-full bg-sky-300 px-6 py-3 text-sm text-navy-950 hover:bg-blue-100 focus-visible:outline-white"
              >
                {t("registerCta")}
              </RegisterLink>
            </div>
            <ol className="space-y-2.5">
              {steps.map((key, i) => (
                <li
                  key={key}
                  className="flex items-center gap-3 rounded-md border border-white/15 bg-white/10 px-3 py-3 sm:px-4"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sky-300 font-display text-sm font-extrabold text-navy-950">
                    {i + 1}
                  </span>
                  <span className="text-body text-slate-100">{t(key)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

/** B9: simulator komisi interaktif. Hasil berasal dari backend (satu sumber rumus). */
async function SimulatorSection() {
  const t = await getTranslations("landing");
  return (
    <section id="simulator" className="scroll-mt-6 bg-white py-14 lg:py-18">
      <div className="container-page space-y-7" data-landing-reveal>
        <SectionHeading title={t("simulatorTitle")} intro={t("simulatorIntro")} />
        <SimulatorSectionCommissionSimulator />
      </div>
    </section>
  );
}
