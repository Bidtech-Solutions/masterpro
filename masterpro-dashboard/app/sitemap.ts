import type { MetadataRoute } from "next";

import { site } from "@/lib/config";

/** sitemap.xml aplikasi dashboard (PRD §9.5): hanya landing; halaman aplikasi dan /login tidak diindeks (lihat robots.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url, changeFrequency: "monthly", priority: 1 }];
}
