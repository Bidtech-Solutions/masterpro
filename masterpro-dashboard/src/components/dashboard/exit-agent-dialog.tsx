"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { confirmAgentExit, previewAgentExit } from "@/lib/api/agents";
import { isApiError } from "@/lib/api/errors";
import { formatRupiah } from "@/lib/format";
import type { Agent, AgentExitPreview } from "@/types/agent";

export function ExitAgentDialog({ agent, onExited }: { agent: Agent; onExited: (agent: Agent) => void }) {
  const t = useTranslations("dashboard.agentExit");
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState<AgentExitPreview>();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());

  useEffect(() => () => request.current?.abort(), []);

  async function loadPreview(exitedAt: string) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(undefined);
    setPreview(undefined);
    try {
      const result = await previewAgentExit(agent.id, exitedAt, controller.signal);
      if (!controller.signal.aborted) setPreview(result);
    } catch (err) {
      if (!controller.signal.aborted) setError(t(exitErrorKey(err, "failed")));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  async function confirmExit() {
    if (!preview || !reason.trim() || saving) return;
    setSaving(true);
    setError(undefined);
    try {
      const updated = await confirmAgentExit(agent.id, preview, reason.trim());
      dialog.current?.close();
      onExited(updated);
    } catch (err) {
      const key = exitErrorKey(err, "submitFailed");
      if (key !== "submitFailed") setPreview(undefined);
      setError(t(key));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDate(today);
          setReason("");
          dialog.current?.showModal();
          void loadPreview(today);
        }}
        className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-rose-800 hover:bg-rose-50 sm:text-sm"
      >
        {t("open")}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="agent-exit-title"
        onCancel={(event) => {
          if (saving) event.preventDefault();
        }}
        onClose={() => request.current?.abort()}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl backdrop:bg-slate-950/50 sm:p-6"
      >
        <h2 id="agent-exit-title" className="font-display text-lg font-extrabold">
          {t("title", { name: agent.user.name })}
        </h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void loadPreview(date);
          }}
          className="my-4 flex flex-wrap items-end gap-3"
        >
          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            {t("date")}
            <input
              type="date"
              max={today}
              required
              disabled={saving}
              value={date}
              onChange={(event) => {
                request.current?.abort();
                setDate(event.target.value);
                setLoading(false);
                setPreview(undefined);
                setError(undefined);
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-slate-900"
            />
          </label>
          <button
            type="submit"
            disabled={loading || saving || !date}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {t("refresh")}
          </button>
        </form>
        {loading && (
          <p role="status" className="text-sm text-slate-600">
            {t("loading")}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-rose-700">
            {error}
          </p>
        )}
        {preview && (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 rounded-xl bg-slate-50 p-4">
              <dt>{t("referral")}</dt>
              <dd className="text-right">{formatRupiah(preview.forfeited.referral_unpaid)}</dd>
              <dt>{t("sharing")}</dt>
              <dd className="text-right">{formatRupiah(preview.forfeited.sharing_balance)}</dd>
              <dt className="font-bold">{t("total")}</dt>
              <dd className="text-right font-bold">{formatRupiah(preview.forfeited.total)}</dd>
              <dt>{t("listings")}</dt>
              <dd className="text-right">{preview.listings_taken_over}</dd>
              <dt>{t("members")}</dt>
              <dd className="text-right">{preview.member_count}</dd>
            </dl>
            {preview.members.length > 0 && (
              <ul className="max-h-36 list-inside list-disc space-y-1 overflow-y-auto text-slate-700">
                {preview.members.map((member) => (
                  <li key={member.agent_id}>{member.name}</li>
                ))}
              </ul>
            )}
            <label className="grid gap-1 font-semibold text-slate-700">
              {t("reason")}
              <textarea
                maxLength={255}
                rows={2}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-3 py-2 font-normal"
              />
            </label>
            <p className="rounded-xl bg-rose-50 p-3 text-rose-900">{t("permanentWarning")}</p>
          </div>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => dialog.current?.close()}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
          >
            {t("close")}
          </button>
          {preview && (
            <button
              type="button"
              disabled={!reason.trim() || saving}
              onClick={() => void confirmExit()}
              className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
            >
              {t(saving ? "saving" : "confirm")}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}

function exitErrorKey(error: unknown, fallback: "failed" | "submitFailed") {
  if (!isApiError(error)) return fallback;
  switch (error.code) {
    case "EXIT_DATE_CONFLICT":
      return "dateConflict";
    case "EXIT_PREVIEW_CHANGED":
      return "previewChanged";
    case "AGENT_EXITED":
      return "alreadyExited";
    default:
      return fallback;
  }
}
