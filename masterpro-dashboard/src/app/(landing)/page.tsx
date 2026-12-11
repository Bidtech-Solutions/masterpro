import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CommissionSection } from "@/components/landing/commission-section";
import { FacilitiesSection } from "@/components/landing/facilities-section";
import { Hero } from "@/components/landing/hero";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHeader } from "@/components/landing/landing-header";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { NetworkSection } from "@/components/landing/network-section";
import { ProgramSection } from "@/components/landing/program-section";
import { RegisterSection } from "@/components/landing/register-section";
import { SimulatorSection } from "@/components/landing/simulator-section";
import { site } from "@/config/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("landing");
  const title = t("metaTitle");
  const description = t("metaDescription");
  const image = { url: site.ogImage, width: 1200, height: 630, alt: t("metaImageAlt") };

  return {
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
  const t = await getTranslations("landing");
  return (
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
  );
}
