"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useEffect, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import type { Agent, NetworkSummary, Payout, PayoutInput } from "@/types/agent";
import { formatRupiah } from "@/lib/utils";
import {
  type CommissionEntry,
  type CommissionKind,
  commissionKinds,
  getNetwork,
  isApiError,
  listAgentDirectory,
  listPayableEntries,
  recordPayout,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";

const fieldClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900";

const errors = {
  ENTRY_NOT_PAYABLE: "entryNotPayable",
  SHARING_THRESHOLD_NOT_MET: "thresholdNotMet",
  PAYOUT_EXCEEDS_BALANCE: "exceedsBalance",
  AGENT_EXITED: "agentExited",
  IDEMPOTENCY_KEY_REUSED: "keyReused",
} as const;

type Payable = {
  key: string;
} & (
  | {
      entries: CommissionEntry[];
    }
  | {
      network: NetworkSummary;
    }
  | {
      failed: true;
    }
);

export default function PayoutForm() {
  return (
    <Suspense fallback={null}>
      <PayoutFormGate />
    </Suspense>
  );
}

/** `?agent_id=` diisi dari tab Pembayaran di detail agen agar agen langsung terpilih. */
function PayoutFormGate() {
  const { user } = useAuth();
  const t = useTranslations("dashboard.payouts");
  const initialAgentId = useSearchParams().get("agent_id") ?? "";
  if (user?.role !== "admin") return <p role="alert">{t("adminOnly")}</p>;
  return <AdminPayoutForm key={user.id} initialAgentId={initialAgentId} />;
}

function AdminPayoutForm({ initialAgentId }: { initialAgentId: string }) {
  const t = useTranslations("dashboard");
  const format = useFormatter();
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  const [agentId, setAgentId] = useState(initialAgentId);
  const [kind, setKind] = useState<CommissionKind>("listing");
  const [selected, setSelected] = useState<string[]>([]);
  const [amount, setAmount] = useState("");
  const [paidAt, setPaidAt] = useState(today);
  const [method, setMethod] = useState("");
  const [note, setNote] = useState("");
  const [payable, setPayable] = useState<Payable>();
  const [saving, setSaving] = useState(false);
  const [recorded, setRecorded] = useState<Payout>();
  const [error, setError] = useState<keyof typeof errors | "unknown">();
  const attemptKeys = useRef(new Map<string, string>());
  const submitting = useRef(false);
  const queryKey = `${agentId}/${kind}`;
  useEffect(() => {
    if (!agentId) return;
    const controller = new AbortController();
    const loading =
      kind === "sharing"
        ? getNetwork(agentId, controller.signal).then((network) => ({ key: queryKey, network }))
        : listPayableEntries(agentId, kind, controller.signal).then((entries) => ({
            key: queryKey,
            entries,
          }));
    void loading
      .then((result) => {
        if (!controller.signal.aborted) setPayable(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPayable({ key: queryKey, failed: true });
      });
    return () => controller.abort();
  }, [agentId, kind, queryKey]);
  function resetSelection() {
    setSelected([]);
    setAmount("");
    setPayable(undefined);
    setError(undefined);
  }
  const current = payable?.key === queryKey ? payable : undefined;
  const entries = current && "entries" in current ? current.entries : [];
  const network = current && "network" in current ? current.network : undefined;
  const total =
    kind === "sharing"
      ? Number(amount)
      : entries.reduce((sum, item) => (selected.includes(item.id) ? sum + item.amount : sum), 0);
  const sharingAllowed = Boolean(
    network?.withdrawable && /^[0-9]+$/.test(amount) && total <= network.sharing_balance,
  );
  const canSave = Boolean(
    agentId &&
    paidAt &&
    paidAt <= today &&
    method.trim() &&
    Number.isSafeInteger(total) &&
    total > 0 &&
    (kind === "sharing" ? sharingAllowed : selected.length > 0),
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave || submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError(undefined);
    const common = { agent_id: agentId, paid_at: paidAt, method: method.trim(), note: note.trim() };
    const payload: PayoutInput =
      kind === "sharing"
        ? { ...common, kind, amount: total }
        : { ...common, kind, entry_ids: [...selected].sort() };
    try {
      const signature = JSON.stringify(payload);
      const key = attemptKeys.current.get(signature) ?? crypto.randomUUID();
      attemptKeys.current.set(signature, key);
      setRecorded(await recordPayout(payload, key));
    } catch (failure) {
      setError(
        isApiError(failure) && Object.hasOwn(errors, failure.code)
          ? (failure.code as keyof typeof errors)
          : "unknown",
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  return (
    <div className="max-w-4xl space-y-6">
      <header>
        <Link
          href={
            initialAgentId ? `/agents/${encodeURIComponent(initialAgentId)}?tab=payouts` : "/agents"
          }
          className="text-sm font-semibold text-sky-700 hover:underline"
        >
          {t(initialAgentId ? "payouts.back" : "agentBackToList")}
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          {t("payouts.record")}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t("payouts.recordHelp")}</p>
      </header>
      {recorded ? (
        <section
          className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900"
          role="status"
        >
          <h2 className="font-semibold">{t("payouts.saved")}</h2>
          <p>
            {t("payouts.savedAmount", { amount: formatRupiah(recorded.amount), agent: recorded.agent.name })}
          </p>
          <p className="font-mono text-sm break-all">{recorded.invoice_no}</p>
        </section>
      ) : (
        <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <fieldset disabled={saving} className="min-w-0 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <AgentDirectorySelect
                  value={agentId}
                  onChange={(id) => {
                    setAgentId(id);
                    resetSelection();
                  }}
                />
              </div>
              <label className="grid grid-cols-1 gap-1 text-xs font-semibold text-slate-700">
                {t("commissions.kind")}
                <select
                  className={fieldClass}
                  value={kind}
                  onChange={(event) => {
                    setKind(event.target.value as CommissionKind);
                    resetSelection();
                  }}
                >
                  {commissionKinds.map((option) => (
                    <option key={option} value={option}>
                      {t(`commissions.kinds.${option}`)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {agentId && !current && (
              <p role="status" className="text-sm text-slate-600">
                {t("payouts.loadingEntries")}
              </p>
            )}
            {current && "failed" in current && (
              <p role="alert" className="text-sm text-red-700">
                {t("payouts.entriesFailed")}
              </p>
            )}
            {current && "entries" in current && (
              <section className="rounded-xl border border-slate-200">
                <h2 className="px-4 py-3 text-sm font-semibold">{t("payouts.payableEntries")}</h2>
                {entries.length === 0 ? (
                  <p className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
                    {t("payouts.noEntries")}
                  </p>
                ) : (
                  <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto border-t border-slate-100">
                    {entries.map((entry) => (
                      <li key={entry.id}>
                        <label className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50">
                          <input
                            type="checkbox"
                            className="size-4 shrink-0 accent-sky-700"
                            checked={selected.includes(entry.id)}
                            onChange={(event) => {
                              const checked = event.target.checked;
                              setSelected((ids) =>
                                checked ? [...ids, entry.id] : ids.filter((id) => id !== entry.id),
                              );
                            }}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold">{entry.property.title}</span>
                            <span className="text-xs text-slate-600">
                              {format.dateTime(new Date(entry.sold_at), {
                                dateStyle: "medium",
                                timeZone: "UTC",
                              })}
                            </span>
                          </span>
                          <span className="shrink-0 font-semibold">{formatRupiah(entry.amount)}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
            {network && (
              <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <p>{t("payouts.sharingAvailable", { amount: formatRupiah(network.sharing_balance) })}</p>
                {!network.withdrawable && (
                  <p className="text-amber-800">
                    {t("payouts.sharingRemaining", { amount: formatRupiah(network.remaining_to_threshold) })}
                  </p>
                )}
                <label className="grid grid-cols-1 gap-1 text-xs font-semibold text-slate-700">
                  {t("payouts.sharingAmount")}
                  <input
                    className={fieldClass}
                    value={amount}
                    inputMode="numeric"
                    pattern="[0-9]+"
                    disabled={!network.withdrawable}
                    onChange={(event) => setAmount(event.target.value)}
                  />
                </label>
                {network.withdrawable && total > network.sharing_balance && (
                  <p className="text-red-700">{t("payouts.exceedsBalance")}</p>
                )}
              </section>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="grid grid-cols-1 gap-1 text-xs font-semibold text-slate-700">
                {t("payouts.paidAt")}
                <input
                  className={fieldClass}
                  type="date"
                  value={paidAt}
                  max={today}
                  required
                  onChange={(event) => setPaidAt(event.target.value)}
                />
              </label>
              <label className="grid grid-cols-1 gap-1 text-xs font-semibold text-slate-700">
                {t("payouts.method")}
                <input
                  className={fieldClass}
                  value={method}
                  maxLength={40}
                  required
                  onChange={(event) => setMethod(event.target.value)}
                />
              </label>
            </div>
            <label className="grid grid-cols-1 gap-1 text-xs font-semibold text-slate-700">
              {t("payouts.note")}
              <textarea
                className={fieldClass}
                rows={3}
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {t(`payouts.${error === "unknown" ? "saveFailed" : errors[error]}`)}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-sm font-semibold text-slate-900">
                {t("payouts.total", {
                  amount: formatRupiah(Number.isSafeInteger(total) && total > 0 ? total : 0),
                })}
              </p>
              <button
                type="submit"
                disabled={!canSave || saving}
                className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
              >
                {t(saving ? "payouts.saving" : "payouts.record")}
              </button>
            </div>
          </fieldset>
        </form>
      )}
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
      <label className="grid w-full max-w-sm grid-cols-1 gap-1 text-xs font-semibold text-slate-700">
        {t("label")}
        <select
          className={fieldClass}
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
