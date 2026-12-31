"use client";

import { useFormatter, useTranslations } from "next-intl";

import { type AuditItem } from "@/lib/api";
import { type AuditAction, auditActions } from "@/lib/config";

export type AuditState = { items: AuditItem[]; totalPages: number } | "failed" | null;

const isKnownAction = (value: string): value is AuditAction =>
  (auditActions as readonly string[]).includes(value);

/** Ringkas perubahan menjadi teks pendek ("field: dari → ke"); detail penuh tetap ada di JSON audit. */
function summarize(changes: unknown): string {
  if (!changes || typeof changes !== "object") return "";
  return Object.entries(changes as Record<string, unknown>)
    .slice(0, 4)
    .map(([key, value]) => {
      if (value && typeof value === "object" && "to" in value) {
        const change = value as { from?: unknown; to?: unknown };
        return `${key}: ${JSON.stringify(change.from)} → ${JSON.stringify(change.to)}`;
      }
      return `${key}: ${JSON.stringify(value)}`;
    })
    .join(" · ");
}

/** Tabel audit trail dengan paginasi, dipakai modul Audit Trail dan tab Audit Trail properti (PRD §7.12). */
export function AuditTable({
  state,
  page,
  setPage,
  showEntity,
}: {
  state: AuditState;
  page: number;
  setPage: (page: number) => void;
  showEntity: boolean;
}) {
  const t = useTranslations("dashboard");
  const format = useFormatter();
  if (state === null) {
    return (
      <p role="status" className="text-sm text-slate-600">
        {t("loading")}
      </p>
    );
  }
  if (state === "failed") {
    return (
      <p role="alert" className="text-sm text-rose-700">
        {t("auditLoadFailed")}
      </p>
    );
  }
  if (state.items.length === 0) return <p className="text-sm text-slate-600">{t("auditEmpty")}</p>;
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="text-xs tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="py-2 pr-4 font-semibold">{t("auditColTime")}</th>
              <th className="py-2 pr-4 font-semibold">{t("auditColActor")}</th>
              <th className="py-2 pr-4 font-semibold">{t("auditColAction")}</th>
              {showEntity && <th className="py-2 pr-4 font-semibold">{t("auditColEntity")}</th>}
              <th className="py-2 font-semibold">{t("auditColDetail")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.items.map((item) => (
              <tr key={item.id} className="align-top">
                <td className="py-2.5 pr-4 whitespace-nowrap text-slate-600">
                  {format.dateTime(new Date(item.created_at), { dateStyle: "medium", timeStyle: "short" })}
                </td>
                <td className="py-2.5 pr-4 text-slate-800">{item.actor?.name ?? t("auditSystemActor")}</td>
                <td className="py-2.5 pr-4 font-semibold text-slate-900">
                  {isKnownAction(item.action) ? t(`auditActions.${item.action}`) : item.action}
                </td>
                {showEntity && (
                  <td className="py-2.5 pr-4 text-slate-700">{item.entity_label ?? item.entity_type}</td>
                )}
                <td className="py-2.5 text-xs break-words text-slate-600">{summarize(item.changes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs sm:gap-3 sm:text-sm">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
          className="rounded-xl border border-slate-200 px-2.5 py-1.5 font-semibold sm:px-3 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          {t("auditPrev")}
        </button>
        <span className="text-center text-slate-600">{t("auditPage", { page, total: state.totalPages })}</span>
        <button
          type="button"
          disabled={page >= state.totalPages}
          onClick={() => setPage(page + 1)}
          className="rounded-xl border border-slate-200 px-2.5 py-1.5 font-semibold sm:px-3 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          {t("auditNext")}
        </button>
      </div>
    </div>
  );
}
