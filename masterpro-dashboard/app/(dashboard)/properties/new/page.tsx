"use client";

import { useTranslations } from "next-intl";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { createPropertyDraft } from "@/lib/api";

/** Membuat draf kosong lalu membuka editor pada halaman detail; draf tersimpan otomatis (PRD PRP-15). */
export default function NewPropertyPage() {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    createPropertyDraft()
      .then((draft) => router.replace(`/properties/${draft.id}`))
      .catch(() => setFailed(true));
  }, [router]);
  return failed ? (
    <div className="space-y-3">
      <p role="alert" className="text-sm text-rose-700">
        {t("newDraftFailed")}
      </p>
      <NextLink href="/properties" className="text-sm font-semibold text-sky-700">
        {t("backToProperties")}
      </NextLink>
    </div>
  ) : (
    <p role="status" className="text-sm text-slate-600">
      {t("newDraftCreating")}
    </p>
  );
}
