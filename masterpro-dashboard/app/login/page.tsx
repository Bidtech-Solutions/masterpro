import { site } from "@/lib/config";

import { type Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { Suspense } from "react";
import { LoginForm } from "./page-client";

export const metadata: Metadata = {
  title: `Login Dashboard — ${site.name}`,
  robots: { index: false, follow: false },
};

/** Halaman login dashboard (AUTH-01, DESIGN.md §7.2) - Split layout dengan form di kanan. */
export default async function DashboardLoginPage() {
  const t = await getTranslations("dashboard");
  return (
    <div className="grid min-h-[100dvh] bg-white lg:grid-cols-2">
      {/* Panel Kiri: Identitas MasterPro (Desktop) - Elegan, Bersih, Matte, Non-Neon */}
      <aside className="relative hidden overflow-hidden bg-[#071833] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        {/* Garis Geometris Halus (Non-Neon, Non-Glow) */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-16 size-96 rounded-full border-[32px] border-white/[0.04]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-20 size-80 rounded-full border border-white/[0.05]"
        />

        {/* Logo MasterPro → website utama */}
        <a
          href={site.webUrl}
          aria-label={t("loginLogoLink")}
          title={t("loginLogoLink")}
          className="relative z-10 flex w-fit items-center gap-3 rounded-md focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
        >
          <Image
            src={site.logoWhite}
            alt={site.name}
            width={1640}
            height={500}
            sizes="180px"
            priority
            className="h-11 w-auto object-contain"
          />
        </a>

        {/* Headline Singkat & Elegan */}
        <div className="relative z-10 max-w-md space-y-3">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-white xl:text-4xl">
            {t("loginPanelTitle")}
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            {site.name} — Real Estate Management System
          </p>
        </div>

        {/* Footer Hak Cipta */}
        <div className="relative z-10 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {site.legalName}. Batam, Kepulauan Riau.
          </p>
        </div>
      </aside>

      {/* Panel Kanan: Form Login di Sebelah Kanan */}
      <main className="flex flex-col p-6 sm:p-10 lg:p-14">
        {/* Logo (mobile) → website utama */}
        <a
          href={site.webUrl}
          aria-label={t("loginLogoLink")}
          title={t("loginLogoLink")}
          className="flex w-fit items-center gap-2 rounded-md focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none lg:hidden"
        >
          <Image
            src={site.logo}
            alt={site.name}
            width={1048}
            height={863}
            sizes="120px"
            className="h-11 w-auto object-contain"
          />
        </a>

        {/* Area Form Login */}
        <div className="mx-auto my-auto w-full max-w-sm py-8">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
