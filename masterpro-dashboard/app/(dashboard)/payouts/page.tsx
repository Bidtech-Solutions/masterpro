"use client";

import Link from "next/link";
import { LuDownload } from "react-icons/lu";
import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import type { Agent, Payout } from "@/types/agent";
import type { ApiSuccess } from "@/types/api";
import { commissionKinds, downloadInvoicePDF, listAgentDirectory, listPayouts } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { useAuth } from "@/lib/auth";

const filterClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900";
const pageClass =
  "rounded-lg border border-slate-200 px-3 py-1.5 font-semibold hover:bg-slate-50 disabled:opacity-40";

export default function PayoutsPage() {
  const invoice = false;
  const { user } = useAuth();
  const t = useTranslations("dashboard.payouts");
  if (!user) return null;
  if (!invoice && user.role !== "admin") return <p role="alert">{t("adminOnly")}</p>;
  return <PayoutRecords key={user.id} admin={user.role === "admin"} invoice={invoice} />;
}

function PayoutRecords({ admin, invoice }: { admin: boolean; invoice: boolean }) {
  const t = useTranslations("dashboard");
  const format = useFormatter();
  const [filter, setFilter] = useState({ agent_id: "", kind: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const [downloadID, setDownloadID] = useState<string>();
  const [downloadFailed, setDownloadFailed] = useState(false);
  const [loaded, setLoaded] = useState<{ key: string; data?: ApiSuccess<Payout[]>; failed?: boolean }>();
  const key = JSON.stringify([filter, page]);
  const invalidRange = Boolean(filter.from && filter.to && filter.from > filter.to);

  useEffect(() => {
    if (invalidRange) return;
    const controller = new AbortController();
    void listPayouts({ ...filter, page }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setLoaded({ key, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ key, failed: true });
      });
    return () => controller.abort();
  }, [filter, invalidRange, key, page]);

  function update(field: keyof typeof filter, value: string) {
    setFilter((previous) => ({ ...previous, [field]: value }));
    setPage(1);
  }

  async function download(payout: Payout) {
    setDownloadID(payout.id);
    setDownloadFailed(false);
    try {
      await downloadInvoicePDF(payout);
    } catch {
      setDownloadFailed(true);
    } finally {
      setDownloadID(undefined);
    }
  }

  const current = loaded?.key === key ? loaded : undefined;
  const payouts = current?.data?.data ?? [];
  const totalPages = current?.data?.meta?.total_pages ?? 0;
  const copy = invoice ? "invoices" : "payouts";

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{t(`${copy}.title`)}</h1>
          <p className="mt-1 text-sm text-slate-600">{t(`${copy}.subtitle`)}</p>
        </div>
        {!invoice && (
          <Link
            href="/payouts/new"
            className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
          >
            {t("payouts.record")}
          </Link>
        )}
      </header>
      {downloadFailed && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {t("invoices.downloadFailed")}
        </p>
      )}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          {admin && (
            <div>
              <AgentDirectorySelect
                allowAll
                value={filter.agent_id}
                onChange={(value) => update("agent_id", value)}
              />
            </div>
          )}
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            {t("commissions.kind")}
            <select
              value={filter.kind}
              className={filterClass}
              onChange={(event) => update("kind", event.target.value)}
            >
              <option value="">{t("commissions.allKinds")}</option>
              {commissionKinds.map((kind) => (
                <option key={kind} value={kind}>
                  {t(`commissions.kinds.${kind}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            {t("commissions.from")}
            <input
              type="date"
              value={filter.from}
              className={filterClass}
              onChange={(event) => update("from", event.target.value)}
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            {t("commissions.to")}
            <input
              type="date"
              value={filter.to}
              className={filterClass}
              onChange={(event) => update("to", event.target.value)}
            />
          </label>
        </div>
        {payouts.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    {t(`${copy}.invoiceNumber`)}
                  </th>
                  {admin && (
                    <th scope="col" className="px-5 py-3">
                      {t("agentDirectory.label")}
                    </th>
                  )}
                  <th scope="col" className="px-5 py-3">
                    {t("commissions.kind")}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {t("payouts.paidAt")}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {t("payouts.method")}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {t("payouts.noteColumn")}
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    {t("commissions.amount")}
                  </th>
                  {invoice && (
                    <th scope="col" className="px-5 py-3 text-right">
                      {t("invoices.file")}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {payouts.map((payout) => (
                  <tr key={payout.id}>
                    <td className="px-5 py-3 font-mono text-xs whitespace-nowrap text-slate-900">
                      {payout.invoice_no}
                    </td>
                    {admin && <td className="px-5 py-3 font-semibold">{payout.agent.name}</td>}
                    <td className="px-5 py-3">{t(`commissions.kinds.${payout.kind}`)}</td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {format.dateTime(new Date(payout.paid_at), { dateStyle: "medium", timeZone: "UTC" })}
                    </td>
                    <td className="px-5 py-3">{payout.method}</td>
                    <td className="max-w-64 px-5 py-3 break-words">{payout.note}</td>
                    <td className="px-5 py-3 text-right font-semibold whitespace-nowrap">
                      {formatRupiah(payout.amount)}
                    </td>
                    {invoice && (
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-sky-800 hover:bg-sky-50 disabled:opacity-50"
                          disabled={Boolean(downloadID)}
                          aria-busy={downloadID === payout.id}
                          onClick={() => void download(payout)}
                        >
                          <LuDownload className="size-4" aria-hidden />
                          {t(downloadID === payout.id ? "invoices.downloading" : "invoices.download")}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p
            role={invalidRange || current?.failed ? "alert" : "status"}
            className="border-t border-slate-100 p-4 text-sm text-slate-600"
          >
            {t(
              invalidRange
                ? "commissions.invalidRange"
                : current?.failed
                  ? `${copy}.historyFailed`
                  : current
                    ? `${copy}.empty`
                    : `${copy}.loading`,
            )}
          </p>
        )}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 p-4 text-xs text-slate-600">
            <button
              type="button"
              className={pageClass}
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              {t("prevPage")}
            </button>
            <span>{t("commissions.page", { page, total: totalPages })}</span>
            <button
              type="button"
              className={pageClass}
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              {t("nextPage")}
            </button>
          </div>
        )}
      </section>
    </div>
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
