"use client";

import { LuLayoutDashboard, LuLogIn, LuLogOut, LuMenu, LuX } from "react-icons/lu";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useState } from "react";

import { dashboardHomeUrl, dashboardLoginUrl, headerNav, paths, site } from "@/lib/config";
import { cn } from "@/lib/utils";

interface NavLinksProps {
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
}

/**
 * Menu utama header dengan penanda halaman aktif (PRD WEB-G-01, DESIGN.md §0 Header).
 * Penanda menu tipe membaca `?type=` katalog; `useSearchParams` dibungkus Suspense agar halaman statis
 * tetap bisa di-prerender (fallback: menu tanpa penanda tipe).
 */
export function NavLinks(props: NavLinksProps) {
  return (
    <Suspense fallback={<NavList {...props} activeType={null} />}>
      <NavLinksWithType {...props} />
    </Suspense>
  );
}

function NavLinksWithType(props: NavLinksProps) {
  const activeType = useSearchParams().get("type");
  return <NavList {...props} activeType={activeType} />;
}

function NavList({ orientation = "horizontal", onNavigate, activeType }: NavLinksProps & { activeType: string | null }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  return (
    <ul className={cn(orientation === "horizontal" ? "flex items-center gap-5 lg:gap-8" : "flex flex-col gap-1")}>
      {headerNav.map((item) => {
        const active = item.type
          ? pathname === paths.properties && activeType === item.type
          : item.href === paths.home
            ? pathname === paths.home
            : pathname.startsWith(item.href);
        return (
          <li key={item.label}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "text-body-sm transition-colors",
                orientation === "horizontal"
                  ? "border-b-2 pb-1"
                  : "block rounded-md px-3 py-3 text-body hover:bg-blue-50",
                active
                  ? "border-blue-600 font-bold text-blue-600"
                  : "border-transparent font-medium text-slate-700 hover:text-blue-600",
              )}
            >
              {t(item.label)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Menu hamburger untuk layar < md (PRD WEB-G-01): Masuk, atau Dashboard + Keluar bila sedang login. */
export function MobileMenu({ loggedIn, onLogout }: { loggedIn: boolean; onLogout: () => Promise<void> }) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("openMenu")}
        aria-expanded={open}
        className="flex size-11 items-center justify-center rounded-md text-navy-900 hover:bg-slate-100"
      >
        <LuMenu className="size-6" aria-hidden />
      </button>
      {open ? (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-navy-950/50"
            aria-label={t("closeMenu")}
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 flex w-80 max-w-[85vw] flex-col gap-5 overflow-y-auto bg-white p-6 shadow-popover">
            <div className="flex items-center justify-between">
              <Link href="/" onClick={() => setOpen(false)} aria-label={t("home")}>
                <Image
                  src={site.logo}
                  alt={site.name}
                  width={1048}
                  height={863}
                  sizes="(max-width: 640px) 140px, 180px"
                  className="h-11 w-auto object-contain sm:h-14"
                />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("closeMenu")}
                className="flex size-11 items-center justify-center rounded-md text-navy-900 hover:bg-slate-100"
              >
                <LuX className="size-6" aria-hidden />
              </button>
            </div>

            <nav>
              <NavLinks orientation="vertical" onNavigate={() => setOpen(false)} />
            </nav>

            <div className="mt-auto flex flex-col gap-3 border-t border-slate-100 pt-5">
              <a
                href={loggedIn ? dashboardHomeUrl : dashboardLoginUrl}
                rel="noopener"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 font-display text-body-sm font-bold text-white shadow-card transition-all hover:bg-blue-700 active:scale-95"
              >
                {loggedIn ? (
                  <LuLayoutDashboard className="size-4" aria-hidden />
                ) : (
                  <LuLogIn className="size-4" aria-hidden />
                )}
                {t(loggedIn ? "dashboard" : "login")}
              </a>
              {loggedIn ? (
                <button
                  type="button"
                  onClick={() => void onLogout().then(() => setOpen(false))}
                  className="flex items-center justify-center gap-2 rounded-md border border-slate-300 px-4 py-2.5 font-display text-body-sm font-bold text-red-600 transition-colors hover:bg-red-50"
                >
                  <LuLogOut className="size-4" aria-hidden />
                  {t("logout")}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
