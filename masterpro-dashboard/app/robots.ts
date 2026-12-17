import type { MetadataRoute } from "next";

import { dashboardNav, site } from "@/lib/config";

/** robots.txt aplikasi dashboard (PRD §9.5): landing boleh diindeks; halaman aplikasi dan /api tidak. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/login", ...dashboardNav.map(({ href }) => href), "/api/"] },
    ],
    host: site.url,
  };
}
