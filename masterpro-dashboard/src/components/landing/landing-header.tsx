import { Menu } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Logo } from "@/components/common/logo";
import { UserCircleSolidIcon } from "@/components/common/solid-icons";

const links = [
  { href: "#program", key: "navProgram" },
  { href: "#komisi", key: "navCommission" },
  { href: "#jaringan", key: "navNetwork" },
  { href: "#fasilitas", key: "navFacilities" },
] as const;

export async function LandingHeader() {
  const t = await getTranslations("landing");

  return (
    <header className="absolute inset-x-0 top-0 z-20 text-white">
      <div className="container-page">
        <div className="relative flex h-[4.5rem] items-center justify-between gap-3 border-b border-white/20 sm:h-20">
          <a href="#atas" className="shrink-0 rounded-sm focus-visible:outline-white">
            <Logo variant="white" priority className="h-9 sm:h-11" />
          </a>
          <nav className="hidden lg:block" aria-label={t("navLabel")}>
            <ul className="flex items-center gap-7 xl:gap-9">
              {links.map(({ href, key }) => (
                <li key={href}>
                  <a
                    href={href}
                    className="rounded-sm text-sm font-semibold hover:text-sky-300 focus-visible:outline-white"
                  >
                    {t(key)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-2">
            <a
              href="/dashboard/login"
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/35 px-3.5 text-sm font-bold text-white transition-colors hover:bg-white/15 focus-visible:outline-white sm:px-5 lg:min-h-11"
            >
              <UserCircleSolidIcon className="size-4 shrink-0" aria-hidden />
              {t("navLogin")}
            </a>
            <details className="lg:hidden">
              <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full border border-white/35 hover:bg-white/15 focus-visible:outline-white [&::-webkit-details-marker]:hidden">
                <Menu className="size-5" aria-hidden />
                <span className="sr-only">{t("navMenu")}</span>
              </summary>
              <nav
                aria-label={t("navLabel")}
                className="absolute top-[calc(100%+0.5rem)] right-0 left-0 rounded-lg border border-slate-200 bg-white p-2 text-navy-900 shadow-popover sm:left-auto sm:w-56"
              >
                <ul>
                  {links.map(({ href, key }) => (
                    <li key={href}>
                      <a
                        href={href}
                        className="block rounded-sm px-4 py-2.5 text-sm font-semibold hover:bg-blue-50"
                      >
                        {t(key)}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </details>
          </div>
        </div>
      </div>
    </header>
  );
}
