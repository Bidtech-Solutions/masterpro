import type { MetadataRoute } from "next";

import { paths } from "@/lib/config";
import { cacheTags, serverGet } from "@/lib/api-server";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

const staticPages = [paths.home, paths.properties];

/** sitemap.xml: halaman statis + semua listing tayang (PRD §9.5). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // TODO(API.md §7.9): endpoint /public/sitemap/properties belum diimplementasi → daftar listing kosong.
  const listings = await serverGet<{ slug: string; updated_at: string }[]>("/public/sitemap/properties", {
    revalidate: 3600,
    tags: [cacheTags.propertiesList],
  }).catch(() => null);
  return [
    ...staticPages.map((path) => ({ url: absoluteUrl(path) })),
    ...(listings?.data ?? []).map((l) => ({
      url: absoluteUrl(paths.property(l.slug)),
      lastModified: l.updated_at,
    })),
  ];
}
