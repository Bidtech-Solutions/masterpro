"use client";

import { LuLogIn, LuMenu, LuX } from "react-icons/lu";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { dashboardLoginUrl, headerNav, site } from "@/lib/config";
import { cn } from "@/lib/utils";

/** Menu utama header dengan penanda halaman aktif (DESIGN.md §0 Header). */
export function NavLinks({
  orientation = "horizontal",
  onNavigate,
}: {
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
}) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  return (
    <ul className={cn(orientation === "horizontal" ? "flex items-center gap-8" : "flex flex-col gap-1")}>
      {headerNav.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <li key={item.href}>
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

/** Menu hamburger untuk layar < md (PRD WEB-G-01). Tombol Masuk menuju dashboard di subdomain agen. */
export function MobileMenu() {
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

            <div className="mt-auto border-t border-slate-100 pt-5">
              <a
                href={dashboardLoginUrl}
                rel="noopener"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 font-display text-body-sm font-bold text-white shadow-card transition-all hover:bg-blue-700 active:scale-95"
              >
                <LuLogIn className="size-4" aria-hidden />
                {t("login")}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
