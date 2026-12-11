"use client";

import { useFormatter, useTranslations } from "next-intl";

import type { PropertyTakeover } from "@/types/property";

export function PropertyTakeoverLabel({ takeover }: { takeover?: PropertyTakeover | null }) {
  const t = useTranslations("dashboard");
  const format = useFormatter();
  if (!takeover) return null;
  const date = format.dateTime(new Date(takeover.exited_at ?? takeover.taken_over_at), {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  });
  return (
    <p className="text-xs whitespace-normal text-slate-600">
      {t("propertyTakenOver", { name: takeover.original_agent.name, date })}
    </p>
  );
}
