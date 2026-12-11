"use client";

import { useFormatter, useTranslations } from "next-intl";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { apiRequest } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { Agent, AgentJoinMethod, AgentLeaderChange, AgentOption } from "@/types/agent";

const joinLabels = {
  sponsoring: "agentJoinSponsoring",
  distribusi: "agentJoinDistribution",
  generasi_pertama: "agentJoinFirstGeneration",
} as const;

const inputClass = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm";
const buttonClass =
  "rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50";

export function AgentLeaderManagement({
  agent,
  onUpdated,
}: {
  agent: Agent;
  onUpdated: (agent: Agent) => void;
}) {
  const t = useTranslations("dashboard");
  const format = useFormatter();
  const dialog = useRef<HTMLDialogElement>(null);
  const historyRequest = useRef<AbortController | null>(null);
  const [method, setMethod] = useState(agent.join_method);
  const [leaderId, setLeaderId] = useState("");
  const [reason, setReason] = useState("");
  const [leaders, setLeaders] = useState<AgentOption[]>([]);
  const [optionsState, setOptionsState] = useState<"loading" | "ready" | "error">("loading");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<AgentLeaderChange[]>([]);
  const [historyState, setHistoryState] = useState<"loading" | "ready" | "error">("loading");

  const company = t("agentCompanyLeader");
  const currentLeader = agent.leader?.name ?? company;
  const requiresLeader = method !== "generasi_pertama";
  const selectedLeader = leaders.find((leader) => leader.id === leaderId);
  const newLeaderId = requiresLeader ? (selectedLeader?.id ?? null) : null;
  const nextLeaderName = requiresLeader ? selectedLeader?.name : company;
  const isSamePlacement = agent.join_method === method && (agent.leader?.id ?? null) === newLeaderId;
  const reasonLength = [...reason.trim()].length;
  const canSave = nextLeaderName && !isSamePlacement && reasonLength >= 3 && reasonLength <= 255;

  useEffect(() => () => historyRequest.current?.abort(), []);

  function openCorrection() {
    setMethod(agent.join_method);
    setLeaderId(agent.leader?.id ?? "");
    setReason("");
    setError(null);
    setNotice(false);
    dialog.current?.showModal();
    void loadOptions();
  }

  async function loadOptions() {
    setOptionsState("loading");
    setLeaders([]);
    try {
      const options = await apiRequest<AgentOption[] | null>("/agents/options", {
        query: { status: "active" },
      });
      setLeaders((options ?? []).filter((option) => option.id !== agent.id));
      setOptionsState("ready");
    } catch {
      setOptionsState("error");
    }
  }

  async function loadHistory() {
    historyRequest.current?.abort();
    const controller = new AbortController();
    historyRequest.current = controller;
    setHistoryState("loading");

    try {
      const entries = await apiRequest<AgentLeaderChange[]>(`/agents/${agent.id}/leader-logs`, {
        signal: controller.signal,
      });
      setHistory(entries);
      setHistoryState("ready");
    } catch {
      if (!controller.signal.aborted) setHistoryState("error");
    }
  }

  async function saveCorrection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave || saving) return;

    setError(null);
    setSaving(true);
    try {
      const updated = await apiRequest<Agent>(`/agents/${agent.id}/leader`, {
        method: "PATCH",
        body: { join_method: method, leader_id: newLeaderId, reason: reason.trim(), confirm: true },
      });
      onUpdated(updated);
      dialog.current?.close();
      setNotice(true);
      if (showHistory) void loadHistory();
    } catch (err) {
      if (isApiError(err) && err.code === "LEADER_CHANGE_NOT_ALLOWED") {
        setError(t("agentLeaderAlreadySold"));
      } else if (isApiError(err) && err.code === "LEADER_INVALID") {
        setError(t("agentLeaderCorrectionInvalid"));
      } else {
        setError(t("agentLeaderCorrectionFailed"));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="agent-leader-heading"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="agent-leader-heading" className="font-display text-base font-extrabold text-navy-900">
            {t("agentLeaderCurrent", { leader: currentLeader })}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{t(joinLabels[agent.join_method])}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {agent.status !== "exited" && (
            <button type="button" onClick={openCorrection} className={buttonClass}>
              {t("agentCorrectLeader")}
            </button>
          )}
          <button
            type="button"
            aria-expanded={showHistory}
            aria-controls="agent-leader-history"
            className={buttonClass}
            onClick={() => {
              setShowHistory(!showHistory);
              if (!showHistory) void loadHistory();
            }}
          >
            {t("agentLeaderHistory")}
          </button>
        </div>
      </div>
      {notice && (
        <p role="status" className="text-sm font-medium text-emerald-700">
          {t("agentLeaderCorrectionDone")}
        </p>
      )}
      <div id="agent-leader-history" hidden={!showHistory} className="border-t border-slate-200 pt-4">
        {historyState === "loading" && (
          <p role="status" className="text-sm text-slate-600">
            {t("loading")}
          </p>
        )}
        {historyState === "error" && (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-rose-700">
              {t("agentLeaderHistoryFailed")}
            </p>
            <button type="button" onClick={loadHistory} className={buttonClass}>
              {t("agentLeaderTryAgain")}
            </button>
          </div>
        )}
        {historyState === "ready" &&
          (history.length ? (
            <ol className="space-y-2">
              {history.map((item) => (
                <li key={item.id} className="rounded-xl bg-slate-50 px-4 py-3 text-sm">
                  <p className="font-semibold text-navy-900">
                    {item.changed_by && item.reason
                      ? t("agentLeaderHistoryChange", {
                          from: item.from_leader?.name ?? company,
                          to: item.to_leader?.name ?? company,
                        })
                      : t("agentLeaderHistoryInitial", { leader: item.to_leader?.name ?? company })}
                  </p>
                  {item.reason && <p className="mt-1 break-words text-slate-700">{item.reason}</p>}
                  <p className="mt-1 text-slate-600">
                    {t(joinLabels[item.join_method])} ·{" "}
                    {item.changed_by?.name ?? t("agentLeaderHistoryMigration")} ·{" "}
                    <time dateTime={item.changed_at}>
                      {format.dateTime(new Date(item.changed_at), {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </time>
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-slate-600">{t("agentLeaderHistoryEmpty")}</p>
          ))}
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="leader-correction-title"
        onCancel={(event) => {
          if (saving) event.preventDefault();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-slate-900/50 sm:p-6"
      >
        <h2 id="leader-correction-title" className="font-display text-lg font-extrabold text-navy-900">
          {t("agentCorrectLeader")}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{t("agentLeaderCorrectionRule")}</p>

        <form onSubmit={saveCorrection} className="mt-4 space-y-4">
          <fieldset disabled={saving} className="space-y-4">
            <div>
              <label htmlFor="correction-method" className="text-sm font-semibold">
                {t("agentJoinMethodLabel")}
              </label>
              <select
                id="correction-method"
                className={inputClass}
                value={method}
                onChange={(event) => {
                  const next = event.target.value as AgentJoinMethod;
                  setMethod(next);
                  if (next === "generasi_pertama") setLeaderId("");
                }}
              >
                {Object.entries(joinLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {t(label)}
                  </option>
                ))}
              </select>
            </div>
            {requiresLeader && (
              <div>
                <label htmlFor="correction-leader" className="text-sm font-semibold">
                  {t("agentLeaderNew")}
                </label>
                <select
                  id="correction-leader"
                  className={inputClass}
                  required
                  value={leaderId}
                  onChange={(event) => setLeaderId(event.target.value)}
                >
                  <option value="">
                    {optionsState === "loading" ? t("loading") : t("agentLeaderPlaceholder")}
                  </option>
                  {leaders.map((leader) => (
                    <option key={leader.id} value={leader.id}>
                      {leader.name}
                    </option>
                  ))}
                </select>
                {optionsState === "error" && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <p role="alert" className="text-sm text-rose-700">
                      {t("agentLeaderOptionsFailed")}
                    </p>
                    <button type="button" onClick={loadOptions} className={buttonClass}>
                      {t("agentLeaderTryAgain")}
                    </button>
                  </div>
                )}
                {optionsState === "ready" && !leaders.length && (
                  <p className="mt-2 text-sm text-slate-600">{t("agentNoActiveLeader")}</p>
                )}
              </div>
            )}
            <div>
              <label htmlFor="correction-reason" className="text-sm font-semibold">
                {t("agentLeaderCorrectionReason")}
              </label>
              <textarea
                id="correction-reason"
                className={inputClass}
                required
                rows={3}
                minLength={3}
                maxLength={255}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
          </fieldset>

          {nextLeaderName && !isSamePlacement && (
            <p className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-navy-900">
              {t("agentLeaderCorrectionConfirmText", {
                agent: agent.user.name,
                current: currentLeader,
                next: nextLeaderName,
              })}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-rose-700">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => dialog.current?.close()}
              className={buttonClass}
            >
              {t("cancel")}
            </button>
            <button
              type="submit"
              disabled={!canSave || saving}
              className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
            >
              {saving ? t("agentSaving") : t("agentLeaderCorrectionConfirm")}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
