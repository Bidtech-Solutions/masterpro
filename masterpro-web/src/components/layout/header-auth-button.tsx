import { LogIn } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { dashboardLoginUrl } from "@/config/site";

/**
 * Tombol "Masuk" di header website.
 * Sejak v1.1 dashboard berada di subdomain sendiri dan cookie sesi bersifat host-only, sehingga website
 * tidak pernah mengetahui status login: tombol ini selalu menuju halaman login dashboard (PRD §10.1, §12.2).
 */
export async function HeaderAuthButton() {
  const t = await getTranslations("nav");
  return (
    <a
      href={dashboardLoginUrl}
      rel="noopener"
      className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 font-display text-body-sm font-bold text-white shadow-card transition-all hover:bg-blue-700 hover:shadow-card-hover active:scale-95"
    >
      <LogIn className="size-4" aria-hidden />
      {t("login")}
    </a>
  );
}
