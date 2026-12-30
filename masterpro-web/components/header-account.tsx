"use client";

import { LuLayoutDashboard, LuLogIn, LuLogOut } from "react-icons/lu";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

import { MobileMenu } from "@/components/mobile-menu";
import { fetchSessionUser, logoutSession, type SessionUser } from "@/lib/api";
import { dashboardHomeUrl, dashboardLoginUrl } from "@/lib/config";
import { initials } from "@/lib/utils";

/**
 * Sisi kanan header (PRD WEB-G-01): tombol ikon Masuk, atau foto profil akun yang sedang login di
 * dashboard. Status dibaca ulang saat tab kembali dibuka agar mengikuti login/logout di dashboard.
 */
export function HeaderAccount() {
  const [user, setUser] = useState<SessionUser | null>(null);

  const reload = useCallback(
    () => fetchSessionUser().then(setUser, () => {}), // API tidak terjangkau: tampilan terakhir dipertahankan
    [],
  );

  useEffect(() => {
    void reload();
    const onVisible = () => {
      if (document.visibilityState === "visible") void reload();
    };
    const onRestore = (e: PageTransitionEvent) => {
      if (e.persisted) void reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onRestore);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onRestore);
    };
  }, [reload]);

  const logout = useCallback(() => logoutSession().then(() => setUser(null), reload), [reload]);

  return (
    <div className="flex items-center gap-3 md:gap-4">
      {user ? <AccountMenu user={user} onLogout={logout} /> : <LoginButton />}
      <MobileMenu loggedIn={user !== null} onLogout={logout} />
    </div>
  );
}

function LoginButton() {
  const t = useTranslations("nav");
  return (
    <a
      href={dashboardLoginUrl}
      rel="noopener"
      aria-label={t("login")}
      title={t("login")}
      className="inline-flex size-10 items-center justify-center rounded-md bg-blue-600 text-white shadow-card transition-all hover:bg-blue-700 hover:shadow-card-hover active:scale-95"
    >
      <LuLogIn className="size-5" aria-hidden />
    </a>
  );
}

function AccountMenu({ user, onLogout }: { user: SessionUser; onLogout: () => Promise<void> }) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item =
    "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-body-sm font-semibold transition-colors";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={t("accountMenu", { name: user.name })}
        title={user.name}
        className="relative grid size-10 place-items-center overflow-hidden rounded-full bg-blue-50 text-sm font-bold text-blue-700 ring-2 ring-blue-100 transition hover:ring-blue-600 active:scale-95"
      >
        {user.avatar_url ? (
          <Image unoptimized src={user.avatar_url} alt="" fill sizes="40px" className="object-cover" />
        ) : (
          <span aria-hidden>{initials(user.name)}</span>
        )}
      </button>
      {open ? (
        <div className="absolute top-full right-0 z-50 mt-3 w-60 rounded-lg border border-slate-200 bg-white p-2 shadow-popover">
          <div className="mb-1 border-b border-slate-100 px-3 pt-1.5 pb-3">
            <p className="truncate font-display text-body-sm font-bold text-navy-900">{user.name}</p>
            <p className="text-caption text-slate-500">{t(user.role === "admin" ? "roleAdmin" : "roleAgent")}</p>
          </div>
          <a href={dashboardHomeUrl} rel="noopener" className={`${item} text-slate-700 hover:bg-blue-50 hover:text-blue-700`}>
            <LuLayoutDashboard className="size-4" aria-hidden />
            {t("dashboard")}
          </a>
          <button
            type="button"
            onClick={() => void onLogout()}
            className={`${item} text-red-600 hover:bg-red-50`}
          >
            <LuLogOut className="size-4" aria-hidden />
            {t("logout")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
