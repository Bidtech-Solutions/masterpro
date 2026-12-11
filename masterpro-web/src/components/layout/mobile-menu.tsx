"use client";

import { LogIn, Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useState } from "react";

import { Logo } from "@/components/common/logo";
import { dashboardLoginUrl } from "@/config/site";
import { Link } from "@/i18n/navigation";

import { LocaleSwitcher } from "./locale-switcher";
import { NavLinks } from "./nav-links";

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
        <Menu className="size-6" aria-hidden />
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
                <Logo className="h-11" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("closeMenu")}
                className="flex size-11 items-center justify-center rounded-md text-navy-900 hover:bg-slate-100"
              >
                <X className="size-6" aria-hidden />
              </button>
            </div>

            <nav>
              <NavLinks orientation="vertical" onNavigate={() => setOpen(false)} />
            </nav>

            <Suspense>
              <LocaleSwitcher className="self-start" />
            </Suspense>

            <div className="mt-auto border-t border-slate-100 pt-5">
              <a
                href={dashboardLoginUrl}
                rel="noopener"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 font-display text-body-sm font-bold text-white shadow-card transition-all hover:bg-blue-700 active:scale-95"
              >
                <LogIn className="size-4" aria-hidden />
                {t("login")}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
