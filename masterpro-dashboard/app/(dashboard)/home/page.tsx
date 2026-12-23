"use client";

import { FaHouse } from "react-icons/fa6";
import {
  LuArrowRight,
  LuBadgeCheck,
  LuBuilding,
  LuCircleCheck,
  LuClock,
  LuDownload,
  LuEye,
  LuFileSpreadsheet,
  LuFileText,
  LuFilter,
  LuKeyRound,
  LuLoaderCircle,
  LuMessageCircle,
  LuUserCheck,
  LuCircleX,
} from "react-icons/lu";

import { useAuth } from "@/lib/auth";
import { apiRequest, downloadPropertiesExcel, listAgents } from "@/lib/api";
import { type Agent } from "@/types/agent";
import {
  type DashboardSummaryResponse,
  type PropertiesSummary,
  type TopViewedProperty,
} from "@/types/dashboard";

import { useTranslations } from "next-intl";
import Image from "next/image";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { CommissionReport } from "./commission-report";

const emptySummary: DashboardSummaryResponse = {
  properties: {
    total: 0,
    draft: 0,
    active: 0,
    sold: 0,
    rented: 0,
    inactive: 0,
  },
  agents: {
    total: 0,
    active: 0,
  },
  totals: {
    view_count: 0,
    whatsapp_click_count: 0,
  },
  top_viewed: [],
  recently_updated: [],
};

/**
 * Ringkasan Dashboard Admin/Agen (DESIGN.md §7.2, API.md §13).
 * Seluruh metrik disinkronkan langsung dari database tanpa angka dummy.
 */
export default function DashboardOverviewPage() {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [summary, setSummary] = useState<DashboardSummaryResponse>(emptySummary);
  const [agents, setAgents] = useState<Agent[]>([]);
  useEffect(() => {
    let mounted = true;
    async function loadOverviewData() {
      try {
        const [summaryData, agentsData] = await Promise.all([
          apiRequest<DashboardSummaryResponse>("/dashboard/summary"),
          isAdmin
            ? listAgents({ per_page: 100 })
                .then((result) => result?.data ?? [])
                .catch(() => [])
            : [],
        ]);
        if (mounted && summaryData) {
          setSummary({
            properties: summaryData.properties ?? emptySummary.properties,
            agents: summaryData.agents ?? emptySummary.agents,
            totals: summaryData.totals ?? emptySummary.totals,
            top_viewed: Array.isArray(summaryData.top_viewed) ? summaryData.top_viewed : [],
            recently_updated: Array.isArray(summaryData.recently_updated) ? summaryData.recently_updated : [],
          });
        }
        if (mounted && Array.isArray(agentsData)) {
          setAgents(agentsData);
        }
      } catch {
        // Keep emptySummary if request fails
      }
    }
    void loadOverviewData();
    return () => {
      mounted = false;
    };
  }, [isAdmin]);
  const activeProps = summary.properties?.active ?? 0;
  const activeAgents = summary.agents?.active ?? agents.filter((a) => a.user?.status === "active").length;
  const totalAgents = summary.agents?.total ?? agents.length;
  const statusBadge = (status: string) => {
    switch (status) {
      case "active":
        return {
          label: t("statusActive"),
          cls: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
        };
      case "draft":
        return {
          label: t("statusDraft"),
          cls: "bg-amber-50 text-amber-700 ring-amber-200/80",
        };
      case "sold":
        return {
          label: t("statusSold"),
          cls: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
        };
      case "rented":
        return {
          label: t("statusRented"),
          cls: "bg-cyan-50 text-cyan-700 ring-cyan-200/80",
        };
      default:
        return {
          label: t("statusInactive"),
          cls: "bg-slate-100 text-slate-600 ring-slate-200",
        };
    }
  };
  return (
    <div className="w-full space-y-6">
      {/* 1. Welcome Greeting Banner */}
      <WelcomeBanner
        userName={user?.name ?? "Admin MasterPro"}
        activeProperties={activeProps}
        standbyAgents={activeAgents}
      />

      {/* 2. Excel Official Report Export Card */}
      {isAdmin && <ExcelExportCard onCustomizeFilter={() => router.push("/properties")} />}

      {/* 3. 4 KPI Summary Cards (Total Listing, Tayang, Terjual, Tersewa) */}
      <KpiStatCards summary={summary.properties} />

      {/* 4. Grid Kesiapan Agen & Aktivitas Interaksi Database */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kiri: Kesiapan Jaringan Agen */}
        {(!user || user.role === "admin") && (
          <div className="lg:col-span-7">
            <AgentReadinessCard activeAgents={activeAgents} totalAgents={totalAgents} agents={agents} />
          </div>
        )}

        {/* Kanan: Total Interaksi Publik & Pembaruan Properti Terkini */}
        <div
          className={
            !user || user.role === "admin"
              ? "flex flex-col gap-6 lg:col-span-5"
              : "grid grid-cols-1 gap-6 lg:col-span-12 lg:grid-cols-2"
          }
        >
          {/* Kartu Akumulasi Tayangan & Klik WhatsApp */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  {t("totalPublicViews")}
                </span>
                <div className="flex size-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <LuEye className="size-4" aria-hidden />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-slate-900">
                {(summary.totals?.view_count ?? 0).toLocaleString("id-ID")}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  {t("totalWaClicks")}
                </span>
                <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <LuMessageCircle className="size-4" aria-hidden />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-emerald-600">
                {(summary.totals?.whatsapp_click_count ?? 0).toLocaleString("id-ID")}
              </p>
            </div>
          </div>

          {/* Kartu Pembaruan Properti Terkini */}
          <div className="flex-1 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex items-center gap-2.5 pb-3.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <LuClock className="size-4" aria-hidden />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">{t("recentlyUpdatedTitle")}</h2>
                <p className="text-[11px] text-slate-500">{t("recentlyUpdatedSubtitle")}</p>
              </div>
            </div>

            {summary.recently_updated.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
                {t("noRecentUpdates")}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {summary.recently_updated.slice(0, 4).map((item) => {
                  const badge = statusBadge(item.status);
                  const dateFormatted = new Intl.DateTimeFormat("id-ID", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(item.updated_at));
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{dateFormatted}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ring-1 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. Most Viewed Properties Table */}
      <TopViewedProperties properties={summary.top_viewed} />

      {/* 6. Laporan komisi perusahaan (B8), pindahan dari halaman Laporan */}
      {isAdmin && (
        <section aria-labelledby="company-report" className="space-y-4">
          <header>
            <h2 id="company-report" className="font-display text-xl font-bold text-slate-900">
              {t("reports.title")}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t("reports.subtitle")}</p>
          </header>
          <CommissionReport key={user?.id} />
        </section>
      )}
    </div>
  );
}

interface AgentReadinessCardProps {
  activeAgents?: number;
  totalAgents?: number;
  agents?: Agent[];
}

function AgentReadinessCard({ agents = [] }: AgentReadinessCardProps) {
  const t = useTranslations("dashboard");
  const sortedAgents = [...agents].sort((a, b) => {
    const aClosing = (a.listing_counts?.sold ?? 0) + (a.listing_counts?.rented ?? 0);
    const bClosing = (b.listing_counts?.sold ?? 0) + (b.listing_counts?.rented ?? 0);
    if (bClosing !== aClosing) return bClosing - aClosing;
    return (b.listing_counts?.active ?? 0) - (a.listing_counts?.active ?? 0);
  });
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
      <div>
        {/* Header Row */}
        <div className="flex items-center justify-between pb-1">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <LuUserCheck className="size-5" aria-hidden />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">{t("agentReadinessTitle")}</h2>
              <p className="text-xs text-slate-500">{t("agentReadinessSubtitle")}</p>
            </div>
          </div>
        </div>

        {/* Real Database Agents List */}
        {sortedAgents.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
            {t("noAgentsRegistered")}
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {sortedAgents.slice(0, 4).map((agent) => {
              const closingCount = (agent.listing_counts?.sold ?? 0) + (agent.listing_counts?.rented ?? 0);
              const activeCount = agent.listing_counts?.active ?? 0;
              const initial = (agent.user?.name || "A").charAt(0).toUpperCase();
              return (
                <NextLink
                  key={agent.id}
                  href={`/agents/${agent.id}`}
                  className="flex items-center justify-between rounded-xl border border-blue-100/80 bg-[#F0F6FF]/60 p-3.5 transition-colors hover:border-blue-200 hover:bg-[#F0F6FF]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0B1F3F] text-xs font-bold text-white shadow-2xs ring-2 ring-white">
                      {agent.user?.avatar_url ? (
                        <Image
                          unoptimized
                          src={agent.user.avatar_url}
                          alt={agent.user.name}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        initial
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{agent.user?.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {agent.service_area || agent.user?.email}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 pl-3 text-right">
                    <p className="text-xs font-bold text-[#1E3A8A] sm:text-sm">
                      {t("closingCount", { count: closingCount })}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
                      {t("activeListingCount", { count: activeCount })}
                    </p>
                  </div>
                </NextLink>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Action - Clean & Simple */}
      <div className="mt-4 flex justify-end border-t border-slate-100 pt-3.5">
        <NextLink
          href="/agents"
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700 hover:underline"
        >
          <span>{t("manageAllAgents")}</span>
          <LuArrowRight className="size-3.5" aria-hidden />
        </NextLink>
      </div>
    </div>
  );
}

interface ExcelExportCardProps {
  onExport?: () => void;
  onCustomizeFilter?: () => void;
}

function ExcelExportCard({ onExport, onCustomizeFilter }: ExcelExportCardProps) {
  const t = useTranslations("dashboard");
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const handleDownload = async () => {
    if (onExport) {
      onExport();
      return;
    }
    try {
      setIsExporting(true);
      setFeedback(null);
      await downloadPropertiesExcel();
      setFeedback({
        type: "success",
        message: "Laporan resmi Excel properti (.xlsx) berhasil diunduh!",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal mengunduh laporan Excel",
      });
    } finally {
      setIsExporting(false);
    }
  };
  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs md:flex-row md:items-center">
      {/* Icon + Title + Description */}
      <div className="flex items-start gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
          <LuFileSpreadsheet className="size-6" aria-hidden />
        </div>

        <div>
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">{t("excelTitle")}</h2>
          <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-slate-500">{t("excelDesc")}</p>

          {feedback && (
            <div
              className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                feedback.type === "success"
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
              }`}
            >
              {feedback.type === "success" ? (
                <LuCircleCheck className="size-3.5 text-emerald-600" aria-hidden />
              ) : (
                <LuCircleX className="size-3.5 text-rose-600" aria-hidden />
              )}
              <span>{feedback.message}</span>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex shrink-0 items-center gap-2.5 self-start md:self-center">
        <button
          type="button"
          onClick={onCustomizeFilter}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <LuFilter className="size-3.5 text-slate-500" aria-hidden />
          <span>{t("customizeFilter")}</span>
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={isExporting}
          className="inline-flex items-center gap-2 rounded-lg bg-[#059669] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#047857] active:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isExporting ? (
            <LuLoaderCircle className="size-3.5 animate-spin text-white" aria-hidden />
          ) : (
            <LuDownload className="size-3.5 text-white" aria-hidden />
          )}
          <span>{isExporting ? "Mengunduh..." : t("downloadExcel")}</span>
        </button>
      </div>
    </div>
  );
}

interface KpiStatCardsProps {
  summary: PropertiesSummary;
}

function KpiStatCards({ summary }: KpiStatCardsProps) {
  const t = useTranslations("dashboard");
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Total Listing */}
      <div className="relative flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            {t("totalListing")}
          </span>
          <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <LuBuilding className="size-4" aria-hidden />
          </div>
        </div>

        <div className="mt-3">
          <p className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{summary.total}</p>
          <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <LuFileText className="size-3.5 text-slate-400" aria-hidden />
            <span>
              {t("draftInactiveBreakdown", {
                draft: summary.draft,
                inactive: summary.inactive,
              })}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Tayang */}
      <div className="relative flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">{t("tayang")}</span>
          <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <LuCircleCheck className="size-4" aria-hidden />
          </div>
        </div>

        <div className="mt-3">
          <p className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{summary.active}</p>
          <div className="mt-2">
            <span className="inline-block rounded-md border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              {t("activePublic")}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Terjual */}
      <div className="relative flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            {t("terjual")}
          </span>
          <div className="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <LuBadgeCheck className="size-4" aria-hidden />
          </div>
        </div>

        <div className="mt-3">
          <p className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{summary.sold}</p>
          <div className="mt-2">
            <span className="inline-block rounded-md border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
              {t("closingDeal")}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Tersewa */}
      <div className="relative flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            {t("tersewa")}
          </span>
          <div className="flex size-8 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600">
            <LuKeyRound className="size-4" aria-hidden />
          </div>
        </div>

        <div className="mt-3">
          <p className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{summary.rented}</p>
          <div className="mt-2">
            <span className="inline-block rounded-md border border-cyan-200/80 bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-700">
              {t("activeRent")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface TopViewedPropertiesProps {
  properties?: TopViewedProperty[];
}

function TopViewedProperties({ properties = [] }: TopViewedPropertiesProps) {
  const t = useTranslations("dashboard");
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
      {/* Table Header Row */}
      <div className="flex items-center justify-between pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <LuEye className="size-4" aria-hidden />
          </div>
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">{t("topViewedTitle")}</h2>
        </div>

        <NextLink
          href="/properties"
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700 hover:underline"
        >
          <span>{t("viewCatalog")}</span>
          <LuArrowRight className="size-3.5" aria-hidden />
        </NextLink>
      </div>

      {/* Table Content */}
      {properties.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center text-xs text-slate-500">
          {t("noTopViewedProperties")}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th scope="col" className="py-3 pr-4 font-semibold">
                  {t("thProperty")}
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  {t("thTypeCity")}
                </th>
                <th scope="col" className="px-4 py-3 text-center font-semibold sm:text-right">
                  {t("thViews")}
                </th>
                <th scope="col" className="py-3 pl-4 text-right font-semibold">
                  {t("thWaClicks")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {properties.map((prop) => {
                const formattedViews = `${prop.view_count.toLocaleString("id-ID")}x`;
                const formattedWa = `${prop.whatsapp_click_count} WA`;
                return (
                  <tr key={prop.id || prop.code} className="transition-colors hover:bg-slate-50/70">
                    {/* Property Column: Image + Title + Code */}
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200">
                          {prop.cover_image_url ? (
                            <Image
                              unoptimized
                              src={prop.cover_image_url}
                              alt={prop.title}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <FaHouse className="size-4" aria-hidden />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900 sm:text-sm">
                            {prop.title}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Type / City Column */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="text-xs font-semibold text-slate-800 capitalize">{prop.property_type}</p>
                      <p className="text-[11px] text-slate-500">
                        {prop.district ? `${prop.district}, ${prop.city_name}` : prop.city_name}
                      </p>
                    </td>

                    {/* Views Column */}
                    <td className="px-4 py-3.5 text-center whitespace-nowrap sm:text-right">
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {formattedViews}
                      </span>
                    </td>

                    {/* WA Clicks Column */}
                    <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                      <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                        {formattedWa}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface WelcomeBannerProps {
  userName: string;
  activeProperties: number;
  standbyAgents: number;
}

function WelcomeBanner({ userName, activeProperties, standbyAgents }: WelcomeBannerProps) {
  const t = useTranslations("dashboard");
  // Format today's date in Indonesian style
  const todayFormatted = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#162E52] bg-gradient-to-r from-[#071833] via-[#0A1F3E] to-[#0E274D] p-6 text-white shadow-sm sm:p-7">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left Section: Greeting & Info */}
        <div className="max-w-2xl">
          <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
            {t("welcomeBack", { name: userName })}
          </h1>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
            {t("bannerDesc", { date: todayFormatted })}
          </p>
        </div>

        {/* Right Section: 2 Separate Metric Highlight Cards */}
        <div className="flex shrink-0 flex-wrap items-center gap-3.5 self-start lg:self-center">
          {/* Card 1: Total Properti Aktif */}
          <div className="min-w-[140px] rounded-xl border border-[#1E3A63] bg-[#102443]/90 px-4.5 py-3 shadow-inner">
            <p className="text-[11px] font-medium text-slate-300">{t("totalActiveProperties")}</p>
            <p className="mt-0.5 font-display text-xl font-bold tracking-tight text-white">
              {t("unitUnit", { count: activeProperties })}
            </p>
          </div>

          {/* Card 2: Agen Standby */}
          <div className="min-w-[140px] rounded-xl border border-[#1E3A63] bg-[#102443]/90 px-4.5 py-3 shadow-inner">
            <p className="text-[11px] font-medium text-slate-300">{t("agentsStandby")}</p>
            <p className="mt-0.5 font-display text-xl font-bold tracking-tight text-white">
              {t("mitraCount", { count: standbyAgents })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
