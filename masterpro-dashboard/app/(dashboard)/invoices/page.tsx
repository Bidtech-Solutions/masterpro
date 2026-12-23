"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth";

import { PayoutRecords } from "./payout-records";

/** Halaman Invoice khusus agen; admin melihat invoice lewat tab di detail agen. */
export default function InvoicesPage() {
  const t = useTranslations("dashboard.invoices");
  const router = useRouter();
  const { user } = useAuth();
  useEffect(() => {
    if (user?.role === "admin") router.replace("/agents");
  }, [router, user?.role]);
  if (user?.role !== "agent") return null;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{t("title")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t("subtitle")}</p>
      </header>
      <PayoutRecords key={user.id} invoice />
    </div>
  );
}
