import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { Inter, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { type IconType } from "react-icons";
import { FaFacebookF, FaInstagram, FaTiktok } from "react-icons/fa6";
import { LuLogIn, LuMail, LuMapPin, LuPhone } from "react-icons/lu";

import "@/styles/globals.css";

import { JsonLd } from "@/components/json-ld";
import { NavigationTracker } from "@/components/navigation-tracker";
import { MobileMenu, NavLinks } from "@/components/mobile-menu";
import {
  dashboardLoginUrl,
  footerPropertyLinks,
  paths,
  popularDistricts,
  serviceCity,
  site,
} from "@/lib/config";
import { organizationJsonLd } from "@/lib/seo";

/** Google Analytics 4 (gtag.js). Hanya website publik; nonaktif bila NEXT_PUBLIC_GA_ID kosong. */
export function GoogleAnalytics() {
  const id = site.gaId;
  if (!id) return null;
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`}
        strategy="afterInteractive"
      />
      <Script id="ga-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${JSON.stringify(id)});`}
      </Script>
    </>
  );
}

/**
 * Tombol ikon "Masuk" di header website (PRD WEB-G-01): label untuk pembaca layar + tooltip.
 * Sejak v1.1 dashboard berada di subdomain sendiri dan cookie sesi bersifat host-only, sehingga website
 * tidak pernah mengetahui status login: tombol ini selalu menuju halaman login dashboard (PRD §10.1, §12.2).
 */
export async function HeaderAuthButton() {
  const t = await getTranslations("nav");
  return (
    <a
      href={dashboardLoginUrl}
      rel="noopener"
      aria-label={t("login")}
      title={t("login")}
      className="inline-flex size-10 items-center justify-center rounded-md bg-blue-600 text-white shadow-card transition-all hover:bg-blue-700 hover:shadow-card-hover active:scale-95"
    >
      <LuLogIn className="size-5" aria-hidden />
    </a>
  );
}

/** Header website (PRD WEB-G-01, DESIGN.md §0). */
export async function SiteHeader() {
  const t = await getTranslations("nav");

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-100 bg-white shadow-nav">
      <div className="container-page flex h-20 items-center justify-between gap-4">
        <Link
          href={paths.home}
          className="shrink-0 transition-transform active:scale-95"
          aria-label={t("home")}
        >
          <Image
            src={site.logoHorizontal}
            alt={site.name}
            width={1640}
            height={500}
            priority
            sizes="(max-width: 640px) 145px, 185px"
            className="h-11 w-auto object-contain sm:h-14"
          />
        </Link>
        <nav className="hidden md:block" aria-label={t("mainNav")}>
          <NavLinks />
        </nav>
        <div className="flex items-center gap-3 md:gap-4">
          <HeaderAuthButton />
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}

const socialIcons: Record<string, IconType> = {
  Instagram: FaInstagram,
  Facebook: FaFacebookF,
  TikTok: FaTiktok,
};

const linkClass = "text-slate-300 text-sm hover:text-white transition-colors";

/** Footer website modern dark mega footer (PRD WEB-G-02, DESIGN.md §0). */
export async function SiteFooter() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-[#0F1E36] bg-[#07132B] pt-16 pb-12 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 border-b border-[#0F1E36] pb-12 lg:grid-cols-12 lg:gap-10">
          {/* Kolom 1: Profil Perusahaan & Kontak */}
          <div className="col-span-2 space-y-4 lg:col-span-4">
            <div className="flex items-center gap-2">
              <Image
                src={site.logoWhite}
                alt={site.name}
                width={1640}
                height={500}
                sizes="(max-width: 640px) 140px, 180px"
                className="h-11 w-auto object-contain sm:h-12"
              />
            </div>
            <p className="max-w-sm pr-4 text-sm leading-relaxed text-slate-300">{t("tagline")}</p>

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
                <LuPhone className="size-4 shrink-0 text-blue-500" aria-hidden />
                <a href={site.contact.phoneHref} className="transition-colors hover:text-white">
                  {site.contact.phone}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <LuMail className="size-4 shrink-0 text-blue-500" aria-hidden />
                <a href={`mailto:${site.contact.email}`} className="transition-colors hover:text-white">
                  {site.contact.email}
                </a>
                <span className="text-slate-500">/</span>
                <a href={`mailto:${site.contact.careerEmail}`} className="transition-colors hover:text-white">
                  {site.contact.careerEmail}
                </a>
              </p>
            </address>

            {/* Social Media Circular Buttons */}
            <div className="flex items-center gap-2.5 pt-2">
              {site.social.map((s) => {
                const Icon = socialIcons[s.name] ?? FaInstagram;
                return (
                  <a
                    key={s.name}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("social", { name: s.name })}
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
            <FooterColumn title={t("propertyTypes")}>
              {footerPropertyLinks.map((l) => (
                <li key={l.label}>
                  <Link href={{ pathname: paths.properties, query: l.query }} className={linkClass}>
                    {t(l.label)}
                  </Link>
                </li>
              ))}
            </FooterColumn>
          </div>

          {/* Kolom 3: Area Populer (kecamatan Kota Batam, PRD WEB-G-02) */}
          <div className="lg:col-span-2">
            <FooterColumn title={t("popularAreas", { city: serviceCity.shortName })}>
              {popularDistricts.map((d) => (
                <li key={d}>
                  <Link href={{ pathname: paths.properties, query: { q: d } }} className={linkClass}>
                    {d}
                  </Link>
                </li>
              ))}
            </FooterColumn>
          </div>

          {/* Kolom 4: Perusahaan */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-3">
            <FooterColumn title={t("company")}>
              <li>
                <Link href="/" className={linkClass}>
                  {nav("home")}
                </Link>
              </li>
              <li>
                <Link href={paths.properties} className={linkClass}>
                  {nav("properties")}
                </Link>
              </li>
              <li>
                <Link href={paths.properties} className={linkClass}>
                  {t("aboutUs")}
                </Link>
              </li>
              <li>
                <a
                  href={`https://wa.me/${site.contact.whatsappAdmin}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {t("contactOffice")}
                </a>
              </li>
              <li>
                <Link href={paths.properties} className={linkClass}>
                  {t("kprPartner")}
                </Link>
              </li>
              <li>
                <Link href={paths.properties} className={linkClass}>
                  {t("privacyPolicy")}
                </Link>
              </li>
              <li>
                <Link href={paths.properties} className={linkClass}>
                  {t("termsConditions")}
                </Link>
              </li>
            </FooterColumn>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-xs text-slate-400 sm:flex-row sm:text-sm">
          <p>{t("copyright", { year, company: site.legalName })}</p>
          <div className="flex items-center gap-6">
            <Link href={paths.properties} className="transition-colors hover:text-white">
              {t("privacyPolicy")}
            </Link>
            <Link href={paths.properties} className="transition-colors hover:text-white">
              {t("termsConditions")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-4 text-base font-bold text-white">{title}</h3>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  );
}

/** Font brand (DESIGN.md §3, §0). Variabel CSS dipakai token @theme di globals.css. */
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["italic"],
  variable: "--font-playfair",
  display: "swap",
});

const fontVariables = `${inter.variable} ${jakarta.variable} ${playfair.variable}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("seo");
  return {
    metadataBase: new URL(site.url),
    title: { default: t("defaultTitle"), template: `%s | ${site.name}` },
    description: t("defaultDescription"),
    applicationName: site.name,
    formatDetection: { telephone: false },
    icons: {
      icon: { url: "/icon.png", sizes: "512x512", type: "image/png" },
      apple: { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    },
  };
}

export const viewport: Viewport = { themeColor: "#0b6bea" };

/** Root layout website publik: berbahasa Indonesia saja (PRD §9.1). */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const messages = await getMessages();
  const t = await getTranslations("common");
  // Hanya namespace yang dipakai Client Component dikirim ke browser.
  const clientMessages = {
    common: messages.common,
    nav: messages.nav,
    home: messages.home,
    properties: messages.properties,
    propertyDetail: messages.propertyDetail,
  };

  return (
    <html lang="id" className={fontVariables} data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:shadow-popover"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider locale="id" messages={clientMessages}>
          <NavigationTracker />
          <SiteHeader />
          <main id="konten" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
        <JsonLd data={organizationJsonLd()} />
        <GoogleAnalytics />
      </body>
    </html>
  );
}
