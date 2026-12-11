import { defineRouting } from "next-intl/routing";

/** Routing bahasa website publik (PRD §5.0, §9.1). Dashboard berada di aplikasi `masterpro-dashboard`. */
export const routing = defineRouting({
  locales: ["id", "en"],
  defaultLocale: "id",
  localePrefix: "always",
  pathnames: {
    "/": "/",
    "/properties": { id: "/properti", en: "/properties" },
    "/properties/[slug]": { id: "/properti/[slug]", en: "/properties/[slug]" },
  },
});

export type Locale = (typeof routing.locales)[number];
export type AppPathname = keyof typeof routing.pathnames;
