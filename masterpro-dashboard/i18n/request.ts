import { getRequestConfig } from "next-intl/server";

import { id } from "./index";

/**
 * Aplikasi dashboard berbahasa Indonesia saja (PRD §9.1): tanpa routing bahasa & tanpa prefix locale di URL.
 * Teks UI tetap disimpan di i18n/id.ts (AGENTS.md §2.5).
 */
export default getRequestConfig(async () => ({
  locale: "id",
  messages: id,
  timeZone: "Asia/Jakarta",
}));

/** Tipe kunci terjemahan: namespace dan kunci yang salah membuat `tsc` gagal (AGENTS.md §2.5). */
declare module "next-intl" {
  interface AppConfig {
    Locale: "id";
    Messages: typeof id;
  }
}
