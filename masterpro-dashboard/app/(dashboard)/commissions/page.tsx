"use client";

import {
  type CommissionEntry,
  commissionKinds,
  commissionStatuses,
  type CommissionSummary,
  getCommissionSummary,
  listAgentDirectory,
  listCommissionEntries,
} from "@/lib/api";
import type { Agent } from "@/types/agent";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";
import { formatRupiah } from "@/lib/utils";
import { type ApiSuccess } from "@/types/api";
import { useFormatter } from "next-intl";

const fieldClass = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900";

const paginationButton =
  "rounded-lg border border-slate-200 px-3 py-1.5 font-semibold hover:bg-slate-50 disabled:opacity-40";

export default function CommissionDashboard() {
  const t = useTranslations("dashboard");
  const { user } = useAuth();
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {t("commissions.title")}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t("commissions.subtitle")}</p>
      </header>
      {user?.role === "admin" && <AdminCommissions key={user.id} />}
      {user?.role === "agent" && <CommissionRecords key={user.id} agentId="" />}
    </div>
  );
}

function AdminCommissions() {
  const [selected, setSelected] = useState("");
  return (
    <>
      <AgentDirectorySelect value={selected} onChange={setSelected} />
      {selected && <CommissionRecords key={selected} agentId={selected} />}
    </>
  );
}

function CommissionRecords({ agentId }: { agentId: string }) {
  const t = useTranslations("dashboard");
  const format = useFormatter();
  const [summary, setSummary] = useState<CommissionSummary>();
  const [summaryFailed, setSummaryFailed] = useState(false);
  const [filters, setFilters] = useState({ kind: "", status: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<{
    key: string;
    result?: ApiSuccess<CommissionEntry[]>;
    failed?: boolean;
  }>();
  const { kind, status, from, to } = filters;
  const invalidRange = Boolean(from && to && from > to);
  const queryKey = JSON.stringify([filters, page]);
  useEffect(() => {
    const controller = new AbortController();
    void getCommissionSummary(agentId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setSummary(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSummaryFailed(true);
      });
    return () => controller.abort();
  }, [agentId]);
  useEffect(() => {
    if (invalidRange) return;
    const controller = new AbortController();
    void listCommissionEntries({ agent_id: agentId, kind, status, from, to, page }, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setHistory({ key: queryKey, result });
      })
      .catch(() => {
        if (!controller.signal.aborted) setHistory({ key: queryKey, failed: true });
      });
    return () => controller.abort();
  }, [agentId, kind, status, from, to, page, invalidRange, queryKey]);
  function updateFilter(field: keyof typeof filters, value: string) {
    setPage(1);
    setFilters((prev) => ({ ...prev, [field]: value }));
  }
  const activeHistory = history?.key === queryKey ? history : undefined;
  const entries = activeHistory?.result?.data ?? [];
  const totalPages = activeHistory?.result?.meta?.total_pages ?? 0;
  return (
    <>
      <section aria-label={t("commissions.summary")} className="space-y-3">
        {summary ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {commissionKinds.map((kind) => (
                <div key={kind} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <h2 className="font-semibold text-slate-900">{t(`commissions.kinds.${kind}`)}</h2>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div>
                      <dt className="text-slate-600">
                        {t(kind === "sharing" ? "commissions.sharingBalance" : "commissions.statuses.unpaid")}
                      </dt>
                      <dd className="text-lg font-bold text-slate-900">
                        {formatRupiah(summary.by_kind[kind].unpaid)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-600">
                        {t(kind === "sharing" ? "commissions.withdrawn" : "commissions.statuses.paid")}
                      </dt>
                      <dd className="font-semibold text-slate-900">
                        {formatRupiah(summary.by_kind[kind].paid)}
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-600">{t("commissions.sharingHelp")}</p>
          </>
        ) : (
          <p role={summaryFailed ? "alert" : "status"} className="text-sm text-slate-600">
            {t(summaryFailed ? "commissions.summaryError" : "commissions.loading")}
          </p>
        )}
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="space-y-4 p-4 sm:p-5">
          <h2 className="font-semibold text-slate-900">{t("commissions.history")}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <label className="grid gap-1 text-xs font-semibold text-slate-700">
              {t("commissions.kind")}
              <select
                className={fieldClass}
                value={kind}
                onChange={(event) => updateFilter("kind", event.target.value)}
              >
                <option value="">{t("commissions.allKinds")}</option>
                {commissionKinds.map((option) => (
                  <option key={option} value={option}>
                    {t(`commissions.kinds.${option}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">
              {t("filterStatusLabel")}
              <select
                className={fieldClass}
                value={status}
                onChange={(event) => updateFilter("status", event.target.value)}
              >
                <option value="">{t("filterAllStatus")}</option>
                {commissionStatuses.map((option) => (
                  <option key={option} value={option}>
                    {t(`commissions.statuses.${option}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">
              {t("commissions.from")}
              <input
                className={fieldClass}
                type="date"
                value={from}
                onChange={(event) => updateFilter("from", event.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-slate-700">
              {t("commissions.to")}
              <input
                className={fieldClass}
                type="date"
                value={to}
                onChange={(event) => updateFilter("to", event.target.value)}
              />
            </label>
          </div>
        </div>
        {entries.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    {t("commissions.saleDate")}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {t("commissions.property")}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {t("commissions.kind")}
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    {t("commissions.amount")}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {t("filterStatusLabel")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {format.dateTime(new Date(entry.sold_at), { dateStyle: "medium", timeZone: "UTC" })}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{entry.property.title}</td>
                    <td className="px-5 py-3">{t(`commissions.kinds.${entry.kind}`)}</td>
                    <td className="px-5 py-3 text-right font-semibold whitespace-nowrap">
                      {formatRupiah(entry.amount)}
                    </td>
                    <td className="px-5 py-3">
                      {t(
                        entry.kind === "sharing" && entry.status === "unpaid"
                          ? "commissions.sharingRecord"
                          : `commissions.statuses.${entry.status}`,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p
            role={invalidRange || activeHistory?.failed ? "alert" : "status"}
            className="border-t border-slate-100 p-5 text-sm text-slate-600"
          >
            {t(
              invalidRange
                ? "commissions.invalidRange"
                : activeHistory?.failed
                  ? "commissions.historyError"
                  : activeHistory
                    ? "commissions.empty"
                    : "commissions.loading",
            )}
          </p>
        )}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 p-4 text-xs text-slate-600">
            <button
              type="button"
              className={paginationButton}
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              {t("prevPage")}
            </button>
            <span>{t("commissions.page", { page, total: totalPages })}</span>
            <button
              type="button"
              className={paginationButton}
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              {t("nextPage")}
            </button>
          </div>
        )}
      </section>
    </>
  );
}

function AgentDirectorySelect({
  value,
  onChange,
  allowAll = false,
}: {
  value: string;
  onChange: (value: string) => void;
  allowAll?: boolean;
}) {
  const t = useTranslations("dashboard.agentDirectory");
  const [agents, setAgents] = useState<Agent[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void listAgentDirectory(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setAgents(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <label className="grid w-full max-w-sm gap-1 text-xs font-semibold text-slate-700">
        {t("label")}
        <select
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
          value={value}
          disabled={!agents?.length}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">{t(agents || failed ? (allowAll ? "all" : "select") : "loading")}</option>
          {agents?.map((agent) => (
            <option value={agent.id} key={agent.id}>
              {agent.user.name} · {agent.user.email}
            </option>
          ))}
        </select>
      </label>
      {failed && (
        <p role="alert" className="text-sm text-red-700">
          {t("error")}
        </p>
      )}
      {agents?.length === 0 && <p className="text-sm text-slate-600">{t("empty")}</p>}
    </>
  );
}
