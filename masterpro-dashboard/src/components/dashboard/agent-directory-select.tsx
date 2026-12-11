"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { listAgentDirectory } from "@/lib/api/agents";
import type { Agent } from "@/types/agent";

export function AgentDirectorySelect({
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
