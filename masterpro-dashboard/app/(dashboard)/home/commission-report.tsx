"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { type CommissionReport as Report, getCommissionReport } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

const fieldClass = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900";

function Stat({ label, value, strong = false }: { label: string; value: number | string; strong?: boolean }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd
        className={
          strong ? "mt-1 text-xl font-bold text-slate-900" : "mt-1 text-lg font-semibold text-slate-900"
        }
      >
        {typeof value === "number" ? formatRupiah(value) : value}
      </dd>
    </div>
  );
}

/**
 * Laporan komisi (B8). Tanpa `agentId` = total perusahaan (Ringkasan admin); dengan `agentId` = hanya sisi
 * yang dikerjakan agen itu (tab Laporan di detail agen).
 */
export function CommissionReport({ agentId = "" }: { agentId?: string }) {
  const t = useTranslations("dashboard.reports");
  const format = useFormatter();
  const [period, setPeriod] = useState({ from: "", to: "" });
  const [result, setResult] = useState<{
    key: string;
    report?: Report;
    failed?: boolean;
  }>();
  const { from, to } = period;
  const invalidRange = Boolean(from && to && from > to);
  const queryKey = JSON.stringify(period);
  useEffect(() => {
    if (invalidRange) return;
    const controller = new AbortController();
    void getCommissionReport({ from, to, agent_id: agentId }, controller.signal)
      .then((report) => {
        if (!controller.signal.aborted) setResult({ key: queryKey, report });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key: queryKey, failed: true });
      });
    return () => controller.abort();
  }, [from, to, agentId, invalidRange, queryKey]);
  const active = result?.key === queryKey ? result : undefined;
  const report = active?.report;
  const day = (value: string) =>
    format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            {t("from")}
            <input
              className={fieldClass}
              type="date"
              value={from}
              onChange={(event) => setPeriod((prev) => ({ ...prev, from: event.target.value }))}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            {t("to")}
            <input
              className={fieldClass}
              type="date"
              value={to}
              onChange={(event) => setPeriod((prev) => ({ ...prev, to: event.target.value }))}
            />
          </label>
        </div>
        <p className="text-xs text-slate-600">{t(agentId ? "agentPeriod" : "defaultPeriod")}</p>
      </section>

      {invalidRange && (
        <p role="alert" className="text-sm text-red-700">
          {t("invalidRange")}
        </p>
      )}
      {!invalidRange && !report && (
        <p role={active?.failed ? "alert" : "status"} className="text-sm text-slate-600">
          {t(active?.failed ? "error" : "loading")}
        </p>
      )}

      {!invalidRange && report && (
        <>
          <section aria-label={t("periodTitle")} className="space-y-3">
            <div>
              <h3 className="font-semibold text-slate-900">{t("periodTitle")}</h3>
              <p className="text-xs text-slate-600">
                {t("periodRange", { from: day(report.period.from), to: day(report.period.to) })}
              </p>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Stat label={t("salesCount")} value={String(report.sales_count)} />
              <Stat label={t("grossCommission")} value={report.gross_commission} />
              <Stat label={t("companyRevenue")} value={report.company_revenue} strong />
              <Stat label={t("companyNet")} value={report.company_net_revenue} />
              <Stat label={t("companySide")} value={report.company_side_revenue} />
            </dl>
            <h4 className="pt-2 text-sm font-semibold text-slate-900">{t("paidOutTitle")}</h4>
            <dl className="grid gap-3 sm:grid-cols-3">
              <Stat label={t("paidAgent")} value={report.paid_out.agent} />
              <Stat label={t("paidReferral")} value={report.paid_out.referral} />
              <Stat label={t("paidSharing")} value={report.paid_out.sharing} />
            </dl>
          </section>

          <section aria-label={t("positionTitle")} className="space-y-3">
            <div>
              <h3 className="font-semibold text-slate-900">{t("positionTitle")}</h3>
              <p className="text-xs text-slate-600">{t("positionDate", { date: day(report.as_of.date) })}</p>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Stat label={t("payableAgent")} value={report.as_of.commission_payable.agent} />
              <Stat label={t("payableReferral")} value={report.as_of.commission_payable.referral} />
              <Stat label={t("payableTotal")} value={report.as_of.commission_payable.total} strong />
              <Stat label={t("sharingHeld")} value={report.as_of.sharing_balance_held} />
              <Stat label={t("forfeited")} value={report.as_of.forfeited_to_company} />
            </dl>
            <p className="text-xs text-slate-600">{t("positionHelp")}</p>
          </section>
        </>
      )}
    </div>
  );
}
