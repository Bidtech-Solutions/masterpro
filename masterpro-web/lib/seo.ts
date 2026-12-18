import type { Metadata } from "next";

import { paths, site } from "@/lib/config";
import type { PropertyDetail } from "@/types/property";

/** URL absolut dari path halaman (mis. "/properti"). */
export function absoluteUrl(path: string): string {
  return new URL(path, site.url).toString();
}

/**
 * Metadata standar halaman publik: canonical, Open Graph, Twitter (PRD §9.3).
 * `title` string memakai template layout; `{ absolute }` dipakai apa adanya (Beranda).
 * Kunci `title` sengaja tidak disertakan bila kosong agar tidak menimpa default layout.
 */
export function buildMetadata(opts: {
  path: string;
  title?: string | { absolute: string };
  description: string;
  image?: string;
  noindex?: boolean;
}): Metadata {
  const url = absoluteUrl(opts.path);
  const image = new URL(opts.image ?? site.ogImage, site.url).toString();
  const shareTitle = typeof opts.title === "object" ? opts.title.absolute : (opts.title ?? site.name);
  return {
    ...(opts.title ? { title: opts.title } : {}),
    description: opts.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: site.name,
      title: shareTitle,
      description: opts.description,
      locale: "id_ID",
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: opts.description,
      images: [image],
    },
    robots: opts.noindex ? { index: false, follow: true } : undefined,
  };
}

/** JSON-LD Organization + RealEstateAgent (PRD §9.4). */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "RealEstateAgent"],
    name: site.name,
    legalName: site.legalName,
    url: site.url,
    logo: new URL(site.logo, site.url).toString(),
    image: new URL(site.ogImage, site.url).toString(),
    email: site.contact.email,
    telephone: site.contact.phone,
    address: { "@type": "PostalAddress", streetAddress: site.contact.address, addressCountry: "ID" },
    sameAs: site.social.map((s) => s.href),
  };
}

/** JSON-LD WebSite + SearchAction untuk Beranda. */
export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: site.url,
    inLanguage: "id",
    potentialAction: {
      "@type": "SearchAction",
      target: `${absoluteUrl(paths.properties)}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

/** JSON-LD RealEstateListing untuk detail properti (PRD WEB-D-13). */
export function realEstateListingJsonLd(p: PropertyDetail) {
  const url = absoluteUrl(paths.property(p.slug));
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    description: p.description,
    url,
    datePosted: p.published_at,
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: "IDR",
      availability: "https://schema.org/InStock",
    },
    ...(p.cover_image ? { image: new URL(p.cover_image.url, site.url).toString() } : {}),
  };
}
