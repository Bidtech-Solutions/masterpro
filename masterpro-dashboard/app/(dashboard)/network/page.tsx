"use client";

import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import type { Agent, NetworkSummary } from "@/types/agent";
import { formatRupiah } from "@/lib/utils";
import { getNetwork, listAgentDirectory } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function NetworkDashboard() {
  const t = useTranslations("dashboard.network");
  const { user } = useAuth();
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t("subtitle")}</p>
      </header>
      {user?.role === "admin" && <AdminNetwork key={user.id} />}
      {user?.role === "agent" && <NetworkDetails key={user.id} />}
    </div>
  );
}

function AdminNetwork() {
  const [selected, setSelected] = useState("");
  return (
    <>
      <AgentDirectorySelect value={selected} onChange={setSelected} />
      {selected && <NetworkDetails key={selected} agentId={selected} />}
    </>
  );
}

function NetworkDetails({ agentId }: { agentId?: string }) {
  const t = useTranslations("dashboard.network");
  const format = useFormatter();
  const [network, setNetwork] = useState<NetworkSummary>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void getNetwork(agentId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setNetwork(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [agentId]);
  if (!network) {
    return (
      <p role={failed ? "alert" : "status"} className="text-sm text-slate-600">
        {t(failed ? "error" : "loading")}
      </p>
    );
  }
  const metrics = [
    { label: t("memberCount"), value: format.number(network.member_count) },
    { label: t("accumulatedOmset"), value: formatRupiah(network.accumulated_omset) },
    { label: t("sharingBalance"), value: formatRupiah(network.sharing_balance) },
  ];
  return (
    <>
      <dl className="grid gap-3 sm:grid-cols-3">
        {metrics.map(({ label, value }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="mt-1 text-xl font-bold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-900">{t("withdrawalThreshold")}</h2>
          <span
            className={
              network.withdrawable
                ? "text-sm font-semibold text-emerald-700"
                : "text-sm font-semibold text-slate-600"
            }
          >
            {network.withdrawable
              ? t("eligible")
              : t("remaining", { amount: formatRupiah(network.remaining_to_threshold) })}
          </span>
        </div>
        <progress
          aria-label={t("withdrawalThreshold")}
          max={network.threshold}
          value={network.accumulated_omset}
          className="mt-3 block h-2 w-full overflow-hidden rounded-full bg-slate-100 accent-sky-600"
        />
        <p className="mt-3 text-sm text-slate-600">
          {t("thresholdHelp", { threshold: formatRupiah(network.threshold) })}
        </p>
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <h2 className="p-4 font-semibold text-slate-900 sm:p-5">{t("members")}</h2>
        {network.members.length === 0 ? (
          <p className="border-t border-slate-100 p-4 text-sm text-slate-600 sm:p-5">{t("noMembers")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    {t("name")}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {t("status")}
                  </th>
                  <th scope="col" className="px-5 py-3">
                    {t("joinedAt")}
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    {t("memberOmset")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {network.members.map((member) => (
                  <tr key={member.agent_id}>
                    <td className="px-5 py-3 font-semibold text-slate-900">{member.name}</td>
                    <td className="px-5 py-3">{t(`statuses.${member.status}`)}</td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {member.joined_at
                        ? format.dateTime(new Date(member.joined_at), {
                            dateStyle: "medium",
                            timeZone: "UTC",
                          })
                        : t("dateMissing")}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold whitespace-nowrap">
                      {formatRupiah(member.omset)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
