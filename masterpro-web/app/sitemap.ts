import type { MetadataRoute } from "next";

import { companyAgentSlug, paths } from "@/lib/config";
import { cacheTags, getPublicAgents, serverGet } from "@/lib/api-server";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

const staticPages = [paths.home, paths.properties, paths.agents, paths.kpr];

/** sitemap.xml: halaman statis, profil agen, dan semua listing tayang (PRD §9.5, WEB-AG-03). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // TODO(API.md §7.9): endpoint /public/sitemap/properties belum diimplementasi → daftar listing kosong.
  const listings = await serverGet<{ slug: string; updated_at: string }[]>("/public/sitemap/properties", {
    revalidate: 3600,
    tags: [cacheTags.propertiesList],
  }).catch(() => null);
  // Profil kantor + semua agen aktif (PRD WEB-AG-03).
  const directory = await getPublicAgents().catch(() => null);
  const agentSlugs = [companyAgentSlug, ...(directory?.agents ?? []).map((a) => a.slug)];
  return [
    ...staticPages.map((path) => ({ url: absoluteUrl(path) })),
    ...agentSlugs.map((slug) => ({ url: absoluteUrl(paths.agent(slug)) })),
    ...(listings?.data ?? []).map((l) => ({
      url: absoluteUrl(paths.property(l.slug)),
      lastModified: l.updated_at,
    })),
  ];
}
