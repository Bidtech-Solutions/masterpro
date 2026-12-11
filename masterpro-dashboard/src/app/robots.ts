import type { MetadataRoute } from "next";

import { site } from "@/config/site";

/** robots.txt aplikasi dashboard (PRD §9.5): landing boleh diindeks, /dashboard dan /api tidak. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/api/"] }],
    host: site.url,
  };
}
