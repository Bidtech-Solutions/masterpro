import createMiddleware from "next-intl/middleware";

import { routing } from "./i18n/routing";

/**
 * Proxy Next.js 16 (pengganti middleware.ts) untuk website publik: routing bahasa next-intl (/ → /id atau /en).
 * Dashboard berada di aplikasi terpisah (`masterpro-dashboard`, subdomain agen) dan tidak melewati proxy ini.
 */
export default createMiddleware(routing);

export const config = {
  // Kecualikan API, route internal, aset Next, dan file statis (mengandung titik: robots.txt, llms.txt, gambar).
  matcher: ["/((?!api|internal|_next|_vercel|.*\\..*).*)"],
};
