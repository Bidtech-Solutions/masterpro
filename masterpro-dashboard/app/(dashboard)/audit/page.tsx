"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { listAuditLogs } from "@/lib/api";
import { auditActions } from "@/lib/config";
import { useAuth } from "@/lib/auth";

import { AuditTable, type AuditState } from "./audit-table";

const entityTypes = ["property", "user", "agent", "sale", "payout"] as const;

/** Modul Audit Trail (admin): daftar dengan pencarian dan filter (PRD §7.12). */
export default function AuditPage() {
  const t = useTranslations("dashboard");
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [debouncedQ, setDebouncedQ] = useState("");
  const [state, setState] = useState<AuditState>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [q]);
  const isAdmin = user?.role === "admin";
  useEffect(() => {
    if (!isAdmin) return;
    const controller = new AbortController();
    listAuditLogs(
      { q: debouncedQ, action, entity_type: entityType, from, to, page, per_page: 25 },
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) setState({ items: result.items, totalPages: result.totalPages });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("failed");
      });
    return () => controller.abort();
  }, [isAdmin, debouncedQ, action, entityType, from, to, page]);
  if (!user) return null;
  if (!isAdmin) return <p role="alert">{t("commissionAdminOnly")}</p>;
  const fieldClass =
    "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-hidden";
  const entityLabel = {
    property: "auditEntityProperty",
    user: "auditEntityUser",
    agent: "auditEntityAgent",
    sale: "auditEntitySale",
    payout: "auditEntityPayout",
  } as const;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{t("auditTitle")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t("auditSubtitle")}</p>
      </div>
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("auditSearch")}
          aria-label={t("auditSearch")}
          className={`${fieldClass} lg:col-span-2`}
        />
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          aria-label={t("auditColAction")}
          className={fieldClass}
        >
          <option value="">{t("auditAllActions")}</option>
          {auditActions.map((value) => (
            <option key={value} value={value}>
              {t(`auditActions.${value}`)}
            </option>
          ))}
        </select>
        <select
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          aria-label={t("auditColEntity")}
          className={fieldClass}
        >
          <option value="">{t("auditAllEntities")}</option>
          {entityTypes.map((value) => (
            <option key={value} value={value}>
              {t(entityLabel[value])}
            </option>
          ))}
        </select>
        <div className="flex flex-col gap-2 min-[390px]:flex-row">
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            aria-label={t("auditFrom")}
            className={`${fieldClass} min-w-0 flex-1`}
          />
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            aria-label={t("auditTo")}
            className={`${fieldClass} min-w-0 flex-1`}
          />
        </div>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <AuditTable state={state} page={page} setPage={setPage} showEntity />
      </section>
    </div>
  );
}
