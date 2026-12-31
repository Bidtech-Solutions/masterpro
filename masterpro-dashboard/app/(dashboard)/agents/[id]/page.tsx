"use client";

import { FaEnvelope, FaPhone, FaMagnifyingGlass } from "react-icons/fa6";
import { LuArrowLeft, LuChevronLeft, LuChevronRight, LuMessageCircle, LuPencil } from "react-icons/lu";

import { apiRequest, confirmAgentExit, isApiError, listAgentListings, previewAgentExit } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import {
  type Agent,
  type AgentExitPreview,
  type AgentJoinMethod,
  type AgentLeaderSummary,
  type AgentOption,
} from "@/types/agent";
import { type DashboardProperty } from "@/types/property";

import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import NextLink from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { CommissionRecords } from "../../commissions/commission-records";
import { CommissionReport } from "../../home/commission-report";
import { PayoutRecords } from "../../invoices/payout-records";
import { NetworkDetails } from "../../network/network-details";

interface AgentLeaderChange {
  id: string;
  from_leader: AgentLeaderSummary | null;
  to_leader: AgentLeaderSummary | null;
  join_method: AgentJoinMethod;
  changed_by: { id: string; name: string } | null;
  changed_at: string;
  reason: string | null;
}

interface AgentListingItem {
  id: string;
  slug: string;
  code: string;
  title: string;
  category: string;
  categoryLabel: string;
  addressSpecs: string;
  price: number;
  priceSuffix?: string;
  views: number;
  status: "active" | "sold" | "rented" | "draft" | "inactive";
  statusLabel: string;
  imageUrl: string;
}

const SLUG_TO_CATEGORY: Record<string, string> = {
  rumah: "house",
  apartemen: "apartment",
  ruko: "shophouse",
  kos: "boarding",
  villa: "villa",
  tanah: "land",
  gudang: "warehouse",
  kantor: "office",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Tayang",
  sold: "Terjual",
  rented: "Tersewa",
  draft: "Draf",
  inactive: "Nonaktif",
};

/** Tab detail agen; nilai dipakai di URL (`?tab=`). Komisi s.d. Laporan dipindah dari menu admin. */
const agentTabs = ["active", "history", "commissions", "network", "payouts", "invoices", "reports"] as const;
type AgentTab = (typeof agentTabs)[number];

const agentTabLabels = {
  active: "tabActiveListings",
  history: "tabTransactionHistory",
  commissions: "agentTabs.commissions",
  network: "agentTabs.network",
  payouts: "agentTabs.payouts",
  invoices: "agentTabs.invoices",
  reports: "agentTabs.reports",
} as const satisfies Record<AgentTab, string>;

function mapPropertyToAgentListing(prop: DashboardProperty): AgentListingItem {
  const specsParts: string[] = [];
  if (prop.location?.district || prop.location?.city?.name) {
    specsParts.push([prop.location.district, prop.location.city?.name].filter(Boolean).join(", "));
  }
  const areaParts: string[] = [];
  if (prop.building_area) areaParts.push(`LB ${prop.building_area}m²`);
  if (prop.land_area) areaParts.push(`LT ${prop.land_area}m²`);
  if (areaParts.length > 0) {
    specsParts.push(areaParts.join(" / "));
  }
  const rawSlug = prop.property_type?.slug || "rumah";
  const category = SLUG_TO_CATEGORY[rawSlug] || rawSlug;
  return {
    id: prop.id,
    slug: prop.slug,
    code: prop.code,
    title: prop.title,
    category,
    categoryLabel: prop.property_type?.name_id || rawSlug,
    addressSpecs: specsParts.join(" • ") || prop.location?.city?.name || "Kota Batam",
    price: prop.price,
    priceSuffix:
      prop.listing_type === "rent" && prop.rent_period
        ? prop.rent_period === "yearly"
          ? "/thn"
          : "/bln"
        : undefined,
    views: prop.view_count ?? 0,
    status: prop.status,
    statusLabel: STATUS_LABELS[prop.status] || prop.status,
    imageUrl: prop.cover_image?.url || "/images/prop-thumb-1.png",
  };
}

function AgentDetailContent() {
  const t = useTranslations("dashboard");
  const format = useFormatter();
  const params = useParams();
  const searchParams = useSearchParams();
  const agentId = (params?.id as string) || "";
  const router = useRouter();
  const requestedTab = searchParams.get("tab");
  const initialTab = agentTabs.find((tab) => tab === requestedTab) ?? "active";
  const [agent, setAgent] = useState<Agent | null>(null);
  const [isLoadingAgent, setIsLoadingAgent] = useState(true);
  const [agentProperties, setAgentProperties] = useState<AgentListingItem[]>([]);
  const [exitNotice, setExitNotice] = useState<string>();
  const [activeTab, setActiveTab] = useState<AgentTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 4;
  // Fetch real agent and real properties from backend
  useEffect(() => {
    let mounted = true;
    async function loadAgentAndProperties() {
      if (!agentId) return;
      try {
        const res = await apiRequest<Agent>(`/agents/${agentId}`);
        if (mounted && res && res.id) {
          setAgent(res);
        }
        const propsRes = await listAgentListings(agentId, res?.status === "exited");
        if (mounted && Array.isArray(propsRes)) {
          setAgentProperties(propsRes.map(mapPropertyToAgentListing));
        }
      } catch {
        if (mounted) {
          setAgent(null);
        }
      } finally {
        if (mounted) {
          setIsLoadingAgent(false);
        }
      }
    }
    void loadAgentAndProperties();
    return () => {
      mounted = false;
    };
  }, [agentId]);
  const activeListings = useMemo(
    () => agentProperties.filter((p) => p.status === "active"),
    [agentProperties],
  );
  const historyListings = useMemo(
    () => agentProperties.filter((p) => p.status === "sold" || p.status === "rented"),
    [agentProperties],
  );
  function handleExit(updated: Agent) {
    setAgent(updated);
    setAgentProperties(historyListings);
    setActiveTab("history");
    setCurrentPage(1);
    setExitNotice(updated.user.name);
    window.dispatchEvent(new CustomEvent("masterpro-summary-refresh"));
  }
  const handleTabChange = (tab: AgentTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    router.replace(`/agents/${agentId}?tab=${tab}`, { scroll: false });
  };
  const listingCounts: Partial<Record<AgentTab, number>> = {
    active: activeListings.length,
    history: historyListings.length,
  };
  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setCurrentPage(1);
  };
  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    setCurrentPage(1);
  };
  const rawListings = activeTab === "history" ? historyListings : activeListings;
  const filteredListings = useMemo(() => {
    return rawListings.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchCode = item.code.toLowerCase().includes(q);
        const matchSpecs = item.addressSpecs.toLowerCase().includes(q);
        if (!matchTitle && !matchCode && !matchSpecs) {
          return false;
        }
      }
      return true;
    });
  }, [rawListings, selectedCategory, searchQuery]);
  const totalFiltered = filteredListings.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / perPage));
  const startIndex = (currentPage - 1) * perPage;
  const paginatedListings = filteredListings.slice(startIndex, startIndex + perPage);
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);
  };
  const getWhatsAppLink = (wa: string) => {
    const clean = wa.replace(/[^0-9]/g, "");
    return `https://wa.me/${clean}`;
  };
  if (isLoadingAgent) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-xs text-slate-400">
        Memuat ringkasan profil agen dari database...
      </div>
    );
  }
  if (!agent) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <p className="text-sm font-bold text-slate-800">Agen tidak ditemukan</p>
        <p className="mt-1 text-xs text-slate-500">
          Data agen dengan ID tersebut tidak tersedia di database.
        </p>
        <NextLink
          href="/agents"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white"
        >
          <LuArrowLeft className="size-3.5" aria-hidden />
          <span>Kembali ke Daftar Agen</span>
        </NextLink>
      </div>
    );
  }
  return (
    <div className="w-full space-y-6 pb-12">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <NextLink
          href="/agents"
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-slate-600 transition-colors hover:bg-slate-100"
        >
          <LuArrowLeft className="size-3.5" aria-hidden />
          <span>Kembali ke Manajemen Agen</span>
        </NextLink>
        <span>/</span>
        <span className="font-bold text-slate-900">{agent.user.name}</span>
      </div>

      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          {t("agentSummaryTitle")}
        </h1>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">{t("agentSummarySubtitle")}</p>
      </div>

      {exitNotice && (
        <p role="status" className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
          {t("agentExit.completed", { name: exitNotice })}
        </p>
      )}

      {/* Top Header Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-xs sm:size-24">
              {agent.user.avatar_url ? (
                <Image
                  unoptimized
                  src={agent.user.avatar_url}
                  alt={agent.user.name}
                  width={96}
                  height={96}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-sky-100 font-display text-xl font-extrabold text-sky-800">
                  {agent.user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-black text-slate-900 sm:text-2xl">
                  {agent.user.name}
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    agent.status === "active"
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border border-slate-200 bg-slate-100 text-slate-600"
                  }`}
                >
                  {agent.status === "exited"
                    ? t("agentStatusExited")
                    : t(agent.status === "active" ? "agentStatusActive" : "agentStatusInactive")}
                </span>
                {agent.exited_at && (
                  <span className="text-xs text-slate-600">
                    {format.dateTime(new Date(agent.exited_at), {
                      dateStyle: "medium",
                      timeZone: "Asia/Jakarta",
                    })}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <div className="flex items-center gap-1.5 font-medium">
                  <FaPhone className="size-3.5 text-slate-400" aria-hidden />
                  <span>{agent.user.phone || `+${agent.whatsapp_number}`}</span>
                </div>
                <div className="flex min-w-0 items-center gap-1.5 font-medium text-slate-500">
                  <FaEnvelope className="size-3.5 shrink-0 text-slate-400" aria-hidden />
                  <span className="min-w-0 break-all">{agent.user.email}</span>
                </div>
              </div>

              <p className="text-xs text-slate-400">
                {agent.bio || agent.service_area || "Property Consultant MasterPro"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={getWhatsAppLink(agent.whatsapp_number)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#22C55E] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#16A34A] sm:text-sm"
            >
              <LuMessageCircle className="size-4 shrink-0" aria-hidden />
              <span>{t("chatWhatsappBtn")}</span>
            </a>

            <NextLink
              href={`/agents/${agent.id}/edit`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0284C7] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#0369A1] sm:text-sm"
            >
              <LuPencil className="size-4 shrink-0" aria-hidden />
              <span>{t("editAgentProfileBtn")}</span>
            </NextLink>
            {agent.status !== "exited" && (
              <ExitAgentDialog key={agent.id} agent={agent} onExited={handleExit} />
            )}
          </div>
        </div>
      </div>

      <AgentLeaderManagement key={agent.id} agent={agent} onUpdated={setAgent} />

      {/* Main Container Card: tab listing, komisi, jaringan, pembayaran, invoice, laporan */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div
          role="tablist"
          aria-label={t("agentTabs.label")}
          className="flex gap-6 overflow-x-auto border-b border-slate-100 px-6 pt-4 sm:gap-8"
        >
          {agentTabs.map((tab) => {
            const selected = activeTab === tab;
            const count = listingCounts[tab];
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleTabChange(tab)}
                className={`relative flex shrink-0 items-center gap-2 pb-3 text-xs font-bold whitespace-nowrap transition-all sm:text-sm ${
                  selected
                    ? "text-sky-600 after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:bg-sky-600"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <span>{t(agentTabLabels[tab])}</span>
                {count !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${selected ? "bg-sky-50 text-sky-700" : "bg-slate-100 text-slate-500"}`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab !== "active" && activeTab !== "history" ? (
          <div role="tabpanel" className="space-y-6 bg-slate-50/60 p-5 sm:p-6">
            {activeTab === "commissions" && <CommissionRecords key={agent.id} agentId={agent.id} />}
            {activeTab === "network" && <NetworkDetails key={agent.id} agentId={agent.id} />}
            {activeTab === "payouts" && (
              <PayoutRecords
                key={agent.id}
                agentId={agent.id}
                invoice={false}
                recordHref={`/payouts/new?agent_id=${encodeURIComponent(agent.id)}`}
              />
            )}
            {activeTab === "invoices" && <PayoutRecords key={agent.id} agentId={agent.id} invoice />}
            {activeTab === "reports" && <CommissionReport key={agent.id} agentId={agent.id} />}
          </div>
        ) : (
          <div role="tabpanel">
        {/* Filter Bar */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="relative w-full sm:w-80">
            <FaMagnifyingGlass
              className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              type="text"
              placeholder={t("searchListingPlaceholderShort")}
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-4 pl-10 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: "all", label: "Semua" },
              { id: "house", label: "Rumah" },
              { id: "apartment", label: "Apartemen" },
              { id: "shophouse", label: "Ruko" },
              { id: "boarding", label: "Gedung Kos" },
              { id: "land", label: "Lahan" },
            ].map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`rounded-xl px-4 py-1.5 text-xs font-bold whitespace-nowrap transition-all ${
                    isSelected
                      ? "bg-slate-900 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Property Row List */}
        {paginatedListings.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            Belum ada data properti pada kategori ini untuk agen {agent.user.name}.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {paginatedListings.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-slate-50/60 sm:flex-row sm:items-center sm:p-6"
              >
                <div className="flex min-w-0 items-center gap-4 sm:gap-5">
                  <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100 shadow-2xs sm:h-22 sm:w-32">
                    <Image
                      unoptimized
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      sizes="128px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div>
                      <span
                        className={`inline-block text-[11px] font-bold ${
                          item.status === "active"
                            ? "text-emerald-600"
                            : item.status === "sold"
                              ? "text-indigo-600"
                              : "text-sky-600"
                        }`}
                      >
                        {item.statusLabel}
                      </span>
                    </div>

                    {item.status === "active" ? (
                      <NextLink
                        href={`/id/properties/${item.slug}`}
                        className="block truncate font-display text-sm font-black text-slate-900 transition-colors hover:text-sky-600 sm:text-base"
                      >
                        {item.title}
                      </NextLink>
                    ) : (
                      <span className="block truncate font-display text-sm font-black text-slate-900 sm:text-base">
                        {item.title}
                      </span>
                    )}

                    <p className="line-clamp-1 text-xs text-slate-400">{item.addressSpecs}</p>
                  </div>
                </div>

                <div className="shrink-0 space-y-1 text-left sm:text-right">
                  <div className="font-display text-base font-black text-slate-900 sm:text-lg">
                    {formatPrice(item.price)}
                    {item.priceSuffix && (
                      <span className="text-xs font-bold text-slate-500">{item.priceSuffix}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs sm:justify-end">
                    <span className="text-slate-400">{item.views} views</span>
                    {item.status === "active" ? (
                      <NextLink
                        href={`/id/properties/${item.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-sky-600 transition-colors hover:text-sky-700"
                      >
                        <span>{t("viewDetailLink")}</span>
                        <span>&gt;</span>
                      </NextLink>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-col gap-3 border-t border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-medium text-slate-500">
            {t("showingListingsCount", {
              shown: paginatedListings.length,
              total: filteredListings.length,
              type: activeTab === "active" ? "aktif" : "riwayat",
            })}
          </p>

          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="flex size-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white"
            >
              <LuChevronLeft className="size-3.5" aria-hidden />
            </button>

            {Array.from({ length: totalPages }).map((_, idx) => {
              const pageNum = idx + 1;
              const isCurrent = pageNum === currentPage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`size-7 rounded-lg text-xs font-bold transition-all ${isCurrent ? "bg-[#0284C7] text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="flex size-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white"
            >
              <LuChevronRight className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AgentDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[300px] items-center justify-center text-xs text-slate-400">
          Memuat ringkasan profil agen...
        </div>
      }
    >
      <AgentDetailContent />
    </Suspense>
  );
}

function ExitAgentDialog({ agent, onExited }: { agent: Agent; onExited: (agent: Agent) => void }) {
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

const joinLabels = {
  sponsoring: "agentJoinSponsoring",
  distribusi: "agentJoinDistribution",
  generasi_pertama: "agentJoinFirstGeneration",
} as const;

const inputClass = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm";

const buttonClass =
  "rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50";

function AgentLeaderManagement({ agent, onUpdated }: { agent: Agent; onUpdated: (agent: Agent) => void }) {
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
