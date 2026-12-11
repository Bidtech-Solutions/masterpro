import { getRequestConfig } from "next-intl/server";

/**
 * Aplikasi dashboard berbahasa Indonesia saja (PRD §9.1): tanpa routing bahasa & tanpa prefix locale di URL.
 * Teks UI tetap disimpan di messages/{id,en}.json berkunci identik (AGENTS.md §2.5).
 */
export default getRequestConfig(async () => ({
  locale: "id",
  messages: (await import("../../messages/id.json")).default,
  timeZone: "Asia/Jakarta",
}));
