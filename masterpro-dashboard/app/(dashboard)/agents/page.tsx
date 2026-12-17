"use client";

import { LuEye, LuMessageCircle, LuPencil, LuUserPlus } from "react-icons/lu";

import Image from "next/image";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { listAgentDirectory, listAgents } from "@/lib/api";
import type { Agent } from "@/types/agent";
import type { ApiSuccess } from "@/types/api";

export default function AgentsDashboardPage() {
  const t = useTranslations("dashboard");

  const [directory, setDirectory] = useState<Agent[]>([]);
  const [directoryFailed, setDirectoryFailed] = useState(false);
  const [leader, setLeader] = useState("");
  const [sort, setSort] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 6;
  const queryKey = JSON.stringify([leader, sort, currentPage]);
  const [pageResult, setPageResult] = useState<{
    key: string;
    result?: ApiSuccess<Agent[]>;
    failed?: boolean;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    void listAgentDirectory(controller.signal)
      .then((agents) => {
        if (!controller.signal.aborted) setDirectory(agents);
      })
      .catch(() => {
        if (!controller.signal.aborted) setDirectoryFailed(true);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void listAgents({ leader_id: leader, sort, page: currentPage, per_page: perPage }, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setPageResult({ key: queryKey, result });
      })
      .catch(() => {
        if (!controller.signal.aborted) setPageResult({ key: queryKey, failed: true });
      });
    return () => controller.abort();
  }, [leader, sort, currentPage, queryKey]);

  const currentResult = pageResult?.key === queryKey ? pageResult : undefined;
  const totalAgents = currentResult?.result?.meta?.total ?? 0;
  const totalPages = currentResult?.result?.meta?.total_pages ?? 0;
  const startIndex = (currentPage - 1) * perPage;
  const paginatedAgents = currentResult?.result?.data ?? [];

  const getWhatsAppLink = (wa: string) => {
    const clean = wa.replace(/[^0-9]/g, "");
    return `https://wa.me/${clean}`;
  };

  const formatPhoneDisplay = (num: string) => {
    const clean = num.replace(/[^0-9]/g, "");
    if (clean.startsWith("62")) {
      const rest = clean.slice(2);
      if (rest.length >= 7) {
        return `+62 ${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`;
      }
      return `+62 ${rest}`;
    }
    return num;
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t("agentsManagementTitle")}
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">{t("agentsManagementSubtitle")}</p>
        </div>

        <NextLink
          href="/agents/new"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#0284C7] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#0369A1] active:scale-[0.98] sm:self-auto sm:text-sm"
        >
          <LuUserPlus className="size-4" aria-hidden />
          <span>{t("addAgentBtn")}</span>
        </NextLink>
      </div>

      {/* Main Table Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-end gap-4 border-b border-slate-100 p-4">
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            {t("filterLeader")}
            <select
              className="min-w-44 rounded-lg border border-slate-200 bg-white px-3 py-2"
              value={leader}
              onChange={(event) => {
                setLeader(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">{t("allLeaders")}</option>
              <option value="company">{t("agentCompanyLeader")}</option>
              {directory
                .filter((agent) => agent.member_count > 0)
                .map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.user.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-700">
            {t("agentListSort")}
            <select
              className="rounded-lg border border-slate-200 bg-white px-3 py-2"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="newest">{t("agentListNewest")}</option>
              <option value="members">{t("agentListMostMembers")}</option>
            </select>
          </label>
          {directoryFailed && (
            <p role="alert" className="text-xs text-red-700">
              {t("leaderDirectoryFailed")}
            </p>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th scope="col" className="px-6 py-4">
                  {t("thAgentCol")}
                </th>
                <th scope="col" className="px-6 py-4">
                  {t("thContactCol")}
                </th>
                <th scope="col" className="px-6 py-4">
                  {t("thLeaderCol")}
                </th>
                <th scope="col" className="px-6 py-4 text-center">
                  {t("thMembersCol")}
                </th>
                <th scope="col" className="px-6 py-4 text-center">
                  {t("thActionCol")}
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-sm">
              {!currentResult || currentResult.failed || paginatedAgents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-xs text-slate-500">
                    {t(
                      !currentResult
                        ? "agentListLoading"
                        : currentResult.failed
                          ? "agentListFailed"
                          : "agentListEmpty",
                    )}
                  </td>
                </tr>
              ) : (
                paginatedAgents.map((ag) => {
                  const initials = getInitials(ag.user.name);
                  const isActive = ag.status === "active";
                  const avatar = ag.user.avatar_url;

                  return (
                    <tr key={ag.id} className="transition-colors hover:bg-slate-50/70">
                      {/* 1. AGEN */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <NextLink
                            href={`/agents/${ag.id}`}
                            className="relative block size-11 shrink-0 transition-opacity hover:opacity-90 sm:size-12"
                          >
                            <div className="size-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
                              {avatar ? (
                                <Image
                                  unoptimized
                                  src={avatar}
                                  alt={ag.user.name}
                                  width={48}
                                  height={48}
                                  className="size-full object-cover"
                                />
                              ) : (
                                <div className="flex size-full items-center justify-center bg-sky-100 text-xs font-bold text-sky-800">
                                  {initials}
                                </div>
                              )}
                            </div>
                            <span
                              className={`absolute right-0 bottom-0 size-3 rounded-full ring-2 ring-white ${
                                isActive ? "bg-emerald-500" : "bg-slate-400"
                              }`}
                              title={t(
                                ag.status === "exited"
                                  ? "agentStatusExited"
                                  : isActive
                                    ? "agentStatusActive"
                                    : "agentStatusInactive",
                              )}
                            />
                          </NextLink>

                          <div className="min-w-0">
                            <NextLink
                              href={`/agents/${ag.id}`}
                              className="block text-xs font-bold text-slate-900 transition-colors hover:text-sky-600 sm:text-sm"
                            >
                              {ag.user.name}
                            </NextLink>
                            {ag.status === "exited" && (
                              <span className="text-xs font-semibold text-slate-600">
                                {t("agentStatusExited")}
                              </span>
                            )}
                            <p className="text-xs text-slate-400">
                              {ag.bio || ag.service_area || "Property Consultant"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* 2. KONTAK & WHATSAPP */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <a
                            href={getWhatsAppLink(ag.whatsapp_number)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 transition-colors hover:text-emerald-600 sm:text-sm"
                          >
                            <span>{formatPhoneDisplay(ag.whatsapp_number)}</span>
                            <LuMessageCircle
                              className="size-3.5 shrink-0 fill-emerald-500 text-emerald-500"
                              aria-hidden
                            />
                          </a>
                          <p className="text-xs text-slate-400">{ag.user.email}</p>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        {ag.leader ? (
                          <NextLink
                            href={`/agents/${ag.leader.id}`}
                            className="font-semibold text-sky-700 hover:underline"
                          >
                            {ag.leader.name}
                          </NextLink>
                        ) : (
                          t("agentCompanyLeader")
                        )}
                      </td>
                      <td className="px-6 py-4 text-center tabular-nums">{ag.member_count}</td>

                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <NextLink
                            href={`/agents/${ag.id}`}
                            title={t("viewAgentDetail")}
                            className="rounded-lg p-2 text-sky-600 transition-colors hover:bg-sky-50"
                          >
                            <LuEye className="size-4" aria-hidden />
                          </NextLink>

                          <NextLink
                            href={`/agents/${ag.id}/edit`}
                            title={t("editAgent")}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                          >
                            <LuPencil className="size-4" aria-hidden />
                          </NextLink>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="flex flex-col gap-3 border-t border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-medium text-slate-500">
            {t("showingAgentsCount", {
              start: totalAgents === 0 ? 0 : startIndex + 1,
              end: totalAgents === 0 ? 0 : startIndex + paginatedAgents.length,
              total: totalAgents,
            })}
          </p>

          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white"
            >
              {t("prevPage")}
            </button>

            <span
              aria-current="page"
              className="rounded-lg bg-sky-700 px-2.5 py-1.5 text-xs font-bold text-white"
            >
              {currentPage}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white"
            >
              {t("nextPage")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
