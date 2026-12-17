"use client";

import type { PropertyTakeover } from "@/types/property";
import { useFormatter, useTranslations } from "next-intl";

import { FaHouse, FaMagnifyingGlass } from "react-icons/fa6";
import {
  LuChevronDown,
  LuCircleCheck,
  LuCircleX,
  LuDownload,
  LuExternalLink,
  LuEye,
  LuLayoutGrid,
  LuList,
  LuLoaderCircle,
  LuMapPin,
  LuMessageSquare,
  LuPencil,
  LuPlus,
  LuRocket,
  LuSlidersHorizontal,
  LuTrash2,
  LuX,
} from "react-icons/lu";

import { serviceCity } from "@/lib/config";
import { useAuth } from "@/lib/auth";
import { apiRequest, deleteDashboardProperty, downloadPropertiesExcel, listOtherProperties } from "@/lib/api";
import { type DashboardProperty, type ListingType, type PropertyStatus } from "@/types/property";

import Image from "next/image";
import NextLink from "next/link";
import {
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

type PropertyMenu = {
  anchor: HTMLButtonElement;
  propertyId: string;
  trigger: "badge" | "edit";
};

function getStatusOptions(
  property: DashboardProperty | false | null | undefined,
  admin: boolean,
): PropertyStatus[] {
  if (!property || property.sale) return [];
  switch (property.status) {
    case "draft":
      return ["draft", "active", "inactive"];
    case "active":
      return property.listing_type === "rent" ? ["active", "rented", "inactive"] : ["active", "inactive"];
    case "inactive":
      return ["inactive", "active", "draft"];
    case "rented":
      return ["rented", "active", "draft", "inactive"];
    case "sold":
      return admin ? ["sold", "active"] : [];
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0]?.slice(0, 2).toUpperCase() || "MP";
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase();
}

function formatPriceDisplay(price: number, listingType: ListingType, rentPeriod: string | null): string {
  if (listingType === "rent") {
    const periodSuffix = rentPeriod === "monthly" ? "/bln" : "/thn";
    if (price >= 1000000000) {
      const b = (price / 1000000000).toLocaleString("id-ID", { maximumFractionDigits: 2 });
      return `Rp ${b} M${periodSuffix}`;
    }
    if (price >= 1000000) {
      const m = (price / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 2 });
      return `Rp ${m} Jt${periodSuffix}`;
    }
    return `Rp ${price.toLocaleString("id-ID")}${periodSuffix}`;
  }
  return `Rp ${price.toLocaleString("id-ID")}`;
}

export default function PropertiesDashboardPage() {
  const t = useTranslations("dashboard");
  const { user } = useAuth();
  // Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearch = useDeferredValue(searchQuery);
  const [scope, setScope] = useState<"mine" | "others">("mine");
  const showOthers = user?.role === "agent" && scope === "others";
  const [transactionFilter, setTransactionFilter] = useState<"all" | "sale" | "rent">("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | PropertyStatus>("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "price_asc" | "price_desc" | "popular">("newest");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 7;
  // Data state
  const [dbProperties, setDbProperties] = useState<DashboardProperty[]>([]);
  const [toast, setToast] = useState<{
    message: string;
    isError?: boolean;
  } | null>(null);
  const [openMenu, setOpenMenu] = useState<PropertyMenu | null>(null);
  const closeMenu = useCallback(() => setOpenMenu(null), []);
  const menuTrigger = (propertyId: string, trigger: PropertyMenu["trigger"]) => {
    const expanded = openMenu?.propertyId === propertyId && openMenu.trigger === trigger;
    return {
      "aria-haspopup": "menu" as const,
      "aria-expanded": expanded,
      "aria-controls": expanded ? PropertyMenuId : undefined,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        const anchor = event.currentTarget;
        setOpenMenu((current) => (current?.anchor === anchor ? null : { anchor, propertyId, trigger }));
      },
    };
  };
  // Export Excel loading state
  const [isExporting, setIsExporting] = useState(false);
  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      setToast({ message: "Menyiapkan file spreadsheet Excel...", isError: false });
      await downloadPropertiesExcel({
        q: searchQuery || undefined,
        status: statusFilter === "all" ? undefined : statusFilter,
        listing_type: transactionFilter === "all" ? undefined : transactionFilter,
        property_type: typeFilter === "all" ? undefined : typeFilter,
        city: cityFilter === "all" ? undefined : serviceCity.slug,
        agent_id: agentFilter === "all" ? undefined : agentFilter,
        sort: sortOrder,
      });
      setToast({ message: "Laporan data properti Excel (.xlsx) berhasil diunduh!", isError: false });
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Gagal mengunduh laporan Excel",
        isError: true,
      });
    } finally {
      setIsExporting(false);
    }
  };
  // Load properties from backend API
  useEffect(() => {
    let mounted = true;
    async function fetchProperties() {
      try {
        const res = await apiRequest<DashboardProperty[]>("/properties?per_page=100");
        if (mounted && res && Array.isArray(res)) {
          setDbProperties(res);
        }
      } catch {
        if (mounted) {
          setDbProperties([]);
        }
      }
    }
    void fetchProperties();
    return () => {
      mounted = false;
    };
  }, []);
  const otherQuery = useMemo(
    () => ({
      page: currentPage,
      per_page: perPage,
      q: deferredSearch.trim().slice(0, 100),
      listing_type: transactionFilter === "all" ? undefined : transactionFilter,
      property_type: typeFilter === "all" ? undefined : typeFilter,
      city: cityFilter === "all" ? undefined : serviceCity.slug,
      sort: sortOrder,
    }),
    [currentPage, perPage, deferredSearch, transactionFilter, typeFilter, cityFilter, sortOrder],
  );
  const otherKey = JSON.stringify(otherQuery);
  const [otherResult, setOtherResult] = useState<{
    key: string;
    items: DashboardProperty[];
    total: number;
    failed: boolean;
  } | null>(null);
  useEffect(() => {
    if (!showOthers) return;
    const controller = new AbortController();
    listOtherProperties(otherQuery, controller.signal)
      .then(({ items, total }) => {
        if (!controller.signal.aborted) setOtherResult({ key: otherKey, items, total, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setOtherResult({ key: otherKey, items: [], total: 0, failed: true });
      });
    return () => controller.abort();
  }, [showOthers, otherKey, otherQuery]);
  const currentOtherResult = otherResult?.key === otherKey ? otherResult : null;
  // Gunakan data asli dari database
  const allProperties = dbProperties;
  // Extract unique agents for dropdown
  const uniqueAgents = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
      }
    >();
    for (const p of allProperties) {
      if (p.agent && !map.has(p.agent.id)) {
        map.set(p.agent.id, {
          id: p.agent.id,
          name: p.agent.name,
        });
      }
    }
    return Array.from(map.values());
  }, [allProperties]);
  // Filtered properties
  const filteredProperties = useMemo(() => {
    return allProperties.filter((p) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchCode = p.code.toLowerCase().includes(q);
        const matchDistrict = (p.location.district || "").toLowerCase().includes(q);
        const matchAgent = (p.agent?.name ?? t("companyListingAgent")).toLowerCase().includes(q);
        if (!matchTitle && !matchCode && !matchDistrict && !matchAgent) return false;
      }
      // Transaction
      if (transactionFilter !== "all" && p.listing_type !== transactionFilter) return false;
      // Property Type
      if (typeFilter !== "all" && p.property_type.slug !== typeFilter) return false;
      // City Filter (normalisasi spasi & huruf besar-kecil)
      if (cityFilter !== "all") {
        const normPropCity = p.location.city.name.toLowerCase().replace(/\s+/g, "");
        const normFilterCity = cityFilter.toLowerCase().replace(/\s+/g, "");
        if (normPropCity !== normFilterCity) return false;
      }
      // Agent Filter
      if (agentFilter !== "all" && (p.agent?.id ?? "company") !== agentFilter) return false;
      // Status Filter
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      return true;
    });
  }, [allProperties, searchQuery, transactionFilter, typeFilter, cityFilter, agentFilter, statusFilter, t]);
  // Sorted properties
  const sortedProperties = useMemo(() => {
    const list = [...filteredProperties];
    switch (sortOrder) {
      case "price_asc":
        return list.sort((a, b) => a.price - b.price);
      case "price_desc":
        return list.sort((a, b) => b.price - a.price);
      case "popular":
        return list.sort((a, b) => b.view_count - a.view_count);
      case "newest":
      default:
        return list.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    }
  }, [filteredProperties, sortOrder]);
  // Pagination calculation
  const totalCount = showOthers ? (currentOtherResult?.total ?? 0) : sortedProperties.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / perPage));
  const startIndex = (currentPage - 1) * perPage;
  const paginatedProperties = showOthers
    ? (currentOtherResult?.items ?? [])
    : sortedProperties.slice(startIndex, startIndex + perPage);
  const menuProperty =
    openMenu && paginatedProperties.find((property) => property.id === openMenu.propertyId);
  const isAdmin = user?.role === "admin";
  const statusOptions = getStatusOptions(menuProperty, isAdmin);
  // Status Change handler
  const handleUpdateStatus = async (propertyId: string, newStatus: PropertyStatus) => {
    if (openMenu?.propertyId === propertyId) openMenu.anchor.focus({ preventScroll: true });
    closeMenu();
    try {
      // If it's a real property from backend DB
      const isReal = dbProperties.some((p) => p.id === propertyId);
      if (isReal) {
        await apiRequest(`/properties/${propertyId}/status`, {
          method: "PATCH",
          body: { status: newStatus },
        });
      }
      // Optimistic update
      setDbProperties((prev) => prev.map((p) => (p.id === propertyId ? { ...p, status: newStatus } : p)));
      setToast({ message: t("statusChangedSuccess") });
      // Notify sidebar badge to refresh counts
      window.dispatchEvent(new CustomEvent("masterpro-summary-refresh"));
      setTimeout(() => setToast(null), 3000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengubah status properti";
      setToast({ message: msg, isError: true });
      setTimeout(() => setToast(null), 4000);
    }
  };
  const handlePropertyDeleted = (propertyId: string) => {
    setDbProperties((prev) => prev.filter((property) => property.id !== propertyId));
    const remainingPages = Math.max(1, Math.ceil((totalCount - 1) / perPage));
    setCurrentPage((page) => Math.min(page, remainingPages));
    setToast({ message: t("deleteListingSuccess") });
    window.dispatchEvent(new CustomEvent("masterpro-summary-refresh"));
  };
  // Reset all filters
  const resetAllFilters = () => {
    setSearchQuery("");
    setTransactionFilter("all");
    setTypeFilter("all");
    setCityFilter("all");
    setAgentFilter("all");
    setStatusFilter("all");
    setSortOrder("newest");
    setCurrentPage(1);
  };
  const getStatusBadgeStyle = (status: PropertyStatus) => {
    switch (status) {
      case "active":
        return "bg-emerald-50 text-emerald-700 border-emerald-200/90";
      case "draft":
        return "bg-amber-50 text-amber-700 border-amber-200/90";
      case "sold":
        return "bg-indigo-50 text-indigo-700 border-indigo-200/90";
      case "rented":
        return "bg-sky-50 text-sky-700 border-sky-200/90";
      case "inactive":
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };
  const getStatusDotColor = (status: PropertyStatus) => {
    switch (status) {
      case "active":
        return "bg-emerald-500";
      case "draft":
        return "bg-amber-500";
      case "sold":
        return "bg-indigo-500";
      case "rented":
        return "bg-sky-500";
      case "inactive":
      default:
        return "bg-slate-400";
    }
  };
  const getStatusLabel = (status: PropertyStatus | "all") => {
    switch (status) {
      case "active":
        return t("statusActive");
      case "draft":
        return t("statusDraft");
      case "sold":
        return t("statusSold");
      case "rented":
        return t("statusRented");
      case "inactive":
        return t("statusInactive");
      case "all":
      default:
        return t("tabAll");
    }
  };
  const getTypeLabel = (slug: string) => {
    switch (slug) {
      case "rumah":
        return "Rumah";
      case "apartemen":
        return "Apartemen";
      case "ruko":
        return "Ruko";
      case "kos":
        return "Gedung Kos";
      case "tanah":
        return "Tanah";
      default:
        return slug;
    }
  };
  const getAgentName = (agentIdOrName: string) => {
    if (agentIdOrName === "company") return t("companyListingAgent");
    const found = uniqueAgents.find((a) => a.id === agentIdOrName || a.name === agentIdOrName);
    return found ? found.name : agentIdOrName;
  };
  const hasActiveFilter =
    searchQuery.trim() !== "" ||
    transactionFilter !== "all" ||
    typeFilter !== "all" ||
    cityFilter !== "all" ||
    agentFilter !== "all" ||
    statusFilter !== "all";
  const statusCounts = useMemo(() => {
    const counts: Record<PropertyStatus | "all", number> = {
      all: allProperties.length,
      active: 0,
      draft: 0,
      sold: 0,
      rented: 0,
      inactive: 0,
    };
    for (const p of allProperties) {
      if (p.status in counts) {
        counts[p.status] = (counts[p.status] ?? 0) + 1;
      }
    }
    return counts;
  }, [allProperties]);
  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl transition-all ${toast.isError ? "border border-rose-700 bg-rose-900" : "bg-slate-900"}`}
        >
          {toast.isError ? (
            <LuCircleX className="size-5 text-rose-400" aria-hidden />
          ) : (
            <LuCircleCheck className="size-5 text-emerald-400" aria-hidden />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Bar matching mockup */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t("managePropertiesTitle")}
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">{t("managePropertiesSubtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {/* Ekspor Excel Button */}
          {user?.role === "admin" && (
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExporting}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              title="Ekspor daftar properti ke file Excel (.xlsx)"
            >
              {isExporting ? (
                <LuLoaderCircle className="size-4 animate-spin text-slate-500" aria-hidden />
              ) : (
                <LuDownload className="size-4 text-emerald-600" aria-hidden />
              )}
              <span>{isExporting ? "Mengekspor..." : t("exportExcel")}</span>
            </button>
          )}

          <NextLink
            href="/properties/new"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0284C7] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#0369A1] active:scale-[0.98] sm:text-sm"
          >
            <LuPlus className="size-4" aria-hidden />
            <span>{t("addPropertyNewBtn")}</span>
          </NextLink>
        </div>
      </div>

      {user?.role === "agent" && (
        <div role="group" aria-label={t("listingScope")} className="flex flex-wrap gap-2">
          {(["mine", "others"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={scope === option}
              onClick={() => {
                if (scope === option) return;
                resetAllFilters();
                closeMenu();
                setOtherResult(null);
                setScope(option);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 aria-pressed:border-sky-700 aria-pressed:bg-sky-700 aria-pressed:text-white"
            >
              {t(option === "mine" ? "listingScopeMine" : "listingScopeOthers")}
            </button>
          ))}
        </div>
      )}

      {/* Quick Status Mode Tabs (Desktop / Large Screen) */}
      {!showOthers && (
        <div className="hidden items-center gap-2 overflow-x-auto pb-0.5 md:flex">
          <button
            type="button"
            onClick={() => {
              setStatusFilter("all");
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              statusFilter === "all"
                ? "bg-slate-900 text-white shadow-xs"
                : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <span>{t("quickStatusAll")}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusFilter === "all" ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-600"}`}
            >
              {statusCounts.all}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter("active");
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              statusFilter === "active"
                ? "bg-emerald-600 text-white shadow-xs"
                : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <span className="inline-block size-2 rounded-full bg-emerald-500" />
            <span>{t("quickStatusActive")}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusFilter === "active" ? "bg-emerald-700 text-white" : "bg-emerald-50 text-emerald-700"}`}
            >
              {statusCounts.active}
            </span>
          </button>

          {/* Mode Draf - Highlighted & Prominent */}
          <button
            type="button"
            onClick={() => {
              setStatusFilter("draft");
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              statusFilter === "draft"
                ? "bg-amber-500 text-white shadow-xs ring-2 ring-amber-400 ring-offset-1"
                : "border-2 border-amber-300/80 bg-amber-50/70 text-amber-900 hover:bg-amber-100/80"
            }`}
          >
            <span className="inline-block size-2 rounded-full bg-amber-500" />
            <span>{t("quickStatusDraft")}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusFilter === "draft" ? "bg-amber-600 text-white" : "bg-amber-200 text-amber-900"}`}
            >
              {statusCounts.draft}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter("sold");
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              statusFilter === "sold"
                ? "bg-indigo-600 text-white shadow-xs"
                : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <span className="inline-block size-2 rounded-full bg-indigo-500" />
            <span>{t("quickStatusSold")}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusFilter === "sold" ? "bg-indigo-700 text-white" : "bg-indigo-50 text-indigo-700"}`}
            >
              {statusCounts.sold}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter("rented");
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              statusFilter === "rented"
                ? "bg-sky-600 text-white shadow-xs"
                : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <span className="inline-block size-2 rounded-full bg-sky-500" />
            <span>{t("quickStatusRented")}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusFilter === "rented" ? "bg-sky-700 text-white" : "bg-sky-50 text-sky-700"}`}
            >
              {statusCounts.rented}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter("inactive");
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              statusFilter === "inactive"
                ? "bg-slate-600 text-white shadow-xs"
                : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <span className="inline-block size-2 rounded-full bg-slate-400" />
            <span>{t("quickStatusInactive")}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusFilter === "inactive" ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-600"}`}
            >
              {statusCounts.inactive}
            </span>
          </button>
        </div>
      )}

      {/* Draft Mode Notice Banner */}
      {statusFilter === "draft" && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between sm:text-sm">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-200/70 text-amber-800">
              <LuPencil className="size-4" aria-hidden />
            </div>
            <div>
              <p className="font-bold text-amber-950">{t("modeDraft")}</p>
              <p className="text-amber-800/90">{t("modeDraftNotice")}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
            <NextLink
              href="/properties/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-amber-700"
            >
              <LuPlus className="size-3.5" aria-hidden />
              <span>{t("addProperty")}</span>
            </NextLink>
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setCurrentPage(1);
              }}
              className="rounded-xl border border-amber-300 bg-white/80 px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-white"
            >
              {t("quickStatusAll")}
            </button>
          </div>
        </div>
      )}

      {/* Filter & Search Card matching mockup */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
        {/* Row 1: Search + 4 Filter Dropdowns */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-4">
            <FaMagnifyingGlass
              className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={t("searchListingPlaceholder")}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3.5 pl-10 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-hidden sm:text-sm"
            />
          </div>

          {/* Transaksi Filter */}
          <div className="md:col-span-2">
            <select
              value={transactionFilter}
              onChange={(e) => {
                setTransactionFilter(e.target.value as "all" | "sale" | "rent");
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 focus:border-sky-500 focus:outline-hidden"
            >
              <option value="all">{t("filterAllTransactions")}</option>
              <option value="sale">{t("forSale")}</option>
              <option value="rent">{t("forRent")}</option>
            </select>
          </div>

          {/* Tipe Properti Filter */}
          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 focus:border-sky-500 focus:outline-hidden"
            >
              <option value="all">{t("allPropertyTypes")}</option>
              <option value="rumah">Rumah</option>
              <option value="apartemen">Apartemen</option>
              <option value="ruko">Ruko</option>
              <option value="kos">Gedung Kos</option>
              <option value="tanah">Tanah</option>
            </select>
          </div>

          {/* Kota Filter */}
          <div className="md:col-span-2">
            <select
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 focus:border-sky-500 focus:outline-hidden"
            >
              <option value="all">{t("filterAllCities")}</option>
              <option value={serviceCity.name}>{serviceCity.name}</option>
            </select>
          </div>

          {/* Agen Filter */}
          {!showOthers && (
            <div className="md:col-span-2">
              <select
                value={agentFilter}
                onChange={(e) => {
                  setAgentFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 focus:border-sky-500 focus:outline-hidden"
              >
                <option value="all">{t("allAgents")}</option>
                {user?.role === "admin" && <option value="company">{t("companyListingAgent")}</option>}
                {uniqueAgents.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Row 2: Filter Aktif Chips + Urutkan + View Switcher */}
        <div className="mt-3.5 flex flex-col gap-2.5 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          {/* Sisi Kiri: Filter Aktif Tag Chips */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              {t("activeFiltersLabel")}
            </span>

            {/* 1. Pencarian Chip */}
            {searchQuery.trim() !== "" && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                <span>
                  {t("filterSearchLabel")}: &ldquo;{searchQuery}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setCurrentPage(1);
                  }}
                  className="rounded-full p-0.5 hover:bg-sky-200/60"
                  aria-label="Remove search query filter"
                >
                  <LuX className="size-3" aria-hidden />
                </button>
              </span>
            )}

            {/* 2. Transaksi Chip */}
            {transactionFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                <span>
                  {t("filterTransactionLabel")}: {transactionFilter === "sale" ? t("forSale") : t("forRent")}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTransactionFilter("all");
                    setCurrentPage(1);
                  }}
                  className="rounded-full p-0.5 hover:bg-sky-200/60"
                  aria-label="Remove transaction filter"
                >
                  <LuX className="size-3" aria-hidden />
                </button>
              </span>
            )}

            {/* 3. Tipe Properti Chip */}
            {typeFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                <span>
                  {t("filterTypeLabel")}: {getTypeLabel(typeFilter)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTypeFilter("all");
                    setCurrentPage(1);
                  }}
                  className="rounded-full p-0.5 hover:bg-sky-200/60"
                  aria-label="Remove property type filter"
                >
                  <LuX className="size-3" aria-hidden />
                </button>
              </span>
            )}

            {/* 4. Kota Chip */}
            {cityFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                <span>
                  {t("filterCityLabel")}: {cityFilter}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCityFilter("all");
                    setCurrentPage(1);
                  }}
                  className="rounded-full p-0.5 hover:bg-sky-200/60"
                  aria-label="Remove city filter"
                >
                  <LuX className="size-3" aria-hidden />
                </button>
              </span>
            )}

            {/* 5. Agen Chip */}
            {agentFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                <span>
                  {t("filterAgentLabel")}: {getAgentName(agentFilter)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAgentFilter("all");
                    setCurrentPage(1);
                  }}
                  className="rounded-full p-0.5 hover:bg-sky-200/60"
                  aria-label="Remove agent filter"
                >
                  <LuX className="size-3" aria-hidden />
                </button>
              </span>
            )}

            {/* 6. Status Chip */}
            {statusFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                <span>
                  {t("filterStatusLabel")}: {getStatusLabel(statusFilter)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
                    setCurrentPage(1);
                  }}
                  className="rounded-full p-0.5 hover:bg-sky-200/60"
                  aria-label="Remove status filter"
                >
                  <LuX className="size-3" aria-hidden />
                </button>
              </span>
            )}

            {/* Neutral fallback when no filters are set */}
            {!hasActiveFilter && <span className="text-xs text-slate-400 italic">{t("quickStatusAll")}</span>}

            {/* Reset All Filters Button */}
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-rose-500 transition-colors hover:text-rose-600 hover:underline"
              >
                {t("resetFilter")}
              </button>
            )}
          </div>

          {/* Sisi Kanan: Switcher Tampilan (Desktop) & Urutkan */}
          <div className="flex flex-wrap items-center gap-3 self-end sm:self-auto">
            {/* View Switcher: Tabel vs Tampilan Gede (Desktop) */}
            <div className="hidden items-center rounded-xl border border-slate-200 bg-slate-50/70 p-0.5 sm:inline-flex">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                title={t("viewTable")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                  viewMode === "table"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <LuList className="size-3.5" aria-hidden />
                <span>{t("viewTable")}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title={t("viewBigCards")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                  viewMode === "grid"
                    ? "bg-[#0284C7] text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <LuLayoutGrid className="size-3.5" aria-hidden />
                <span>{t("viewBigCards")}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <LuSlidersHorizontal className="size-3.5 text-slate-400" aria-hidden />
              <span className="text-xs font-medium text-slate-500">{t("sortBy")}</span>
              <select
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value as "newest" | "price_asc" | "price_desc" | "popular");
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 focus:border-sky-500 focus:outline-hidden"
              >
                <option value="newest">{t("sortRecentlyUpdated")}</option>
                <option value="price_asc">{t("sortPriceAsc")}</option>
                <option value="price_desc">{t("sortPriceDesc")}</option>
                <option value="popular">{t("sortPopular")}</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Table Card matching mockup */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        {showOthers && !currentOtherResult ? (
          <p role="status" className="p-8 text-center text-sm text-slate-600">
            {t("listingLoading")}
          </p>
        ) : showOthers && currentOtherResult?.failed ? (
          <p role="alert" className="p-8 text-center text-sm text-rose-700">
            {t("listingLoadFailed")}
          </p>
        ) : viewMode === "grid" ? (
          /* Mode Grid: Card Properti yang Simpel & Bersih */
          <div className="p-4 sm:p-5">
            {paginatedProperties.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400">{t("noPropertiesFound")}</div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {paginatedProperties.map((prop) => {
                  const agentName = prop.agent?.name ?? t("companyListingAgent");
                  const initials = getInitials(agentName);
                  const canChangeStatus = !showOthers && getStatusOptions(prop, isAdmin).length > 0;
                  const isSale = prop.listing_type === "sale";
                  const isDraft = prop.status === "draft";
                  const coverUrl = prop.cover_image?.url;
                  const publicUrl = prop.public_url || `/id/properties/${prop.slug}`;
                  return (
                    <div
                      key={prop.id}
                      className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-white shadow-xs transition-all hover:border-slate-300 hover:shadow-md ${isDraft ? "border-amber-300/80 ring-1 ring-amber-100" : "border-slate-200/90"}`}
                    >
                      {/* 1. Foto Cover Bersih */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-slate-100 bg-slate-100 ring-1 ring-slate-900/10 ring-inset">
                        {coverUrl ? (
                          <Image
                            unoptimized
                            src={coverUrl}
                            alt={prop.title}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-300">
                            <FaHouse className="size-10" aria-hidden />
                          </div>
                        )}

                        {/* Status Badge (Kiri Atas) */}
                        <div className="absolute top-3 left-3 z-10">
                          {!canChangeStatus ? (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusBadgeStyle(prop.status)}`}
                            >
                              <span className={`size-1.5 rounded-full ${getStatusDotColor(prop.status)}`} />
                              {getStatusLabel(prop.status)}
                            </span>
                          ) : (
                            <button
                              type="button"
                              {...menuTrigger(prop.id, "badge")}
                              aria-label={`${t("actionChangeStatus")} · ${getStatusLabel(prop.status)}`}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-xs backdrop-blur-md transition-all ${getStatusBadgeStyle(prop.status)}`}
                            >
                              <span className={`size-1.5 rounded-full ${getStatusDotColor(prop.status)}`} />
                              <span>{getStatusLabel(prop.status)}</span>
                              <LuChevronDown className="size-3 opacity-60" aria-hidden />
                            </button>
                          )}
                        </div>

                        {/* Tag Transaksi (Kanan Atas) */}
                        <span
                          className={`absolute top-3 right-3 z-10 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase shadow-xs backdrop-blur-md ${isSale ? "bg-slate-900/80 text-white" : "bg-[#0284C7]/80 text-white"}`}
                        >
                          {isSale ? t("forSale") : t("forRent")}
                        </span>
                      </div>

                      {/* 2. Isi Informasi Card Simpel */}
                      <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
                        <div>
                          {/* Harga Listing Utama */}
                          <div className="font-display text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                            {formatPriceDisplay(prop.price, prop.listing_type, prop.rent_period)}
                          </div>

                          {/* Judul & Lokasi */}
                          {prop.status === "active" ? (
                            <NextLink
                              href={publicUrl}
                              className="mt-1 line-clamp-1 block text-sm font-bold text-slate-800 transition-colors hover:text-sky-600"
                            >
                              {prop.title}
                            </NextLink>
                          ) : (
                            <span className="mt-1 line-clamp-1 block text-sm font-bold text-slate-800">
                              {prop.title}
                            </span>
                          )}
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                            <LuMapPin className="size-3 shrink-0 text-slate-400" aria-hidden />
                            <span className="truncate">
                              {prop.location.district ? `${prop.location.district}, ` : ""}
                              {prop.location.city.name}
                            </span>
                          </p>
                        </div>

                        {/* Spesifikasi Fisik 1 Baris Elegan */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                          {prop.bedrooms ? (
                            <span>
                              <strong className="font-bold text-slate-800">{prop.bedrooms}</strong> KT
                            </span>
                          ) : null}
                          {prop.bedrooms && prop.bathrooms ? <span className="text-slate-300">•</span> : null}
                          {prop.bathrooms ? (
                            <span>
                              <strong className="font-bold text-slate-800">{prop.bathrooms}</strong> KM
                            </span>
                          ) : null}
                          {(prop.bedrooms || prop.bathrooms) && prop.land_area ? (
                            <span className="text-slate-300">•</span>
                          ) : null}
                          {prop.land_area ? (
                            <span>
                              LT <strong className="font-bold text-slate-800">{prop.land_area}</strong>m²
                            </span>
                          ) : null}
                          {prop.land_area && prop.building_area ? (
                            <span className="text-slate-300">•</span>
                          ) : null}
                          {prop.building_area ? (
                            <span>
                              LB <strong className="font-bold text-slate-800">{prop.building_area}</strong>m²
                            </span>
                          ) : null}
                        </div>

                        {/* 3. Footer Sederhana (Agen & Aksi Cepat) */}
                        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                          {/* Agen Penanggung Jawab */}
                          <div className="flex min-w-0 items-center gap-2">
                            <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[10px] font-bold text-sky-800 ring-1 ring-sky-200">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-700">{agentName}</p>
                              <PropertyTakeoverLabel takeover={prop.takeover} />
                            </div>
                          </div>

                          {/* Tombol Aksi Ringkas */}
                          <div className="flex shrink-0 items-center gap-1.5">
                            <NextLink
                              href={`/properties/${prop.id}`}
                              className="rounded-lg px-2 py-1.5 font-semibold text-sky-700 hover:bg-sky-50"
                            >
                              {t("listingDetails")}
                            </NextLink>
                            {!showOthers &&
                              (isDraft ? (
                                <>
                                  <NextLink
                                    href="/properties/new"
                                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50/80 px-2.5 py-1 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
                                  >
                                    <LuPencil className="size-3 text-amber-700" aria-hidden />
                                    <span>{t("continueEditDraft")}</span>
                                  </NextLink>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateStatus(prop.id, "active")}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-emerald-700"
                                  >
                                    <LuRocket className="size-3" aria-hidden />
                                    <span>{t("publishNow")}</span>
                                  </button>
                                </>
                              ) : (
                                <>
                                  {prop.status === "active" ? (
                                    <NextLink
                                      href={publicUrl}
                                      target="_blank"
                                      className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                                      title={t("actionViewWeb")}
                                    >
                                      <LuExternalLink className="size-3.5" aria-hidden />
                                    </NextLink>
                                  ) : (
                                    <span
                                      className="cursor-not-allowed rounded-lg p-1.5 text-slate-300"
                                      title={`${t("actionViewWeb")} (${getStatusLabel(prop.status)})`}
                                    >
                                      <LuExternalLink className="size-3.5" aria-hidden />
                                    </span>
                                  )}
                                  {canChangeStatus && (
                                    <button
                                      type="button"
                                      {...menuTrigger(prop.id, "edit")}
                                      className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                                      title={t("actionChangeStatus")}
                                    >
                                      <LuPencil className="size-3.5" aria-hidden />
                                    </button>
                                  )}
                                </>
                              ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Table View matching mockup */
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  <th scope="col" className="px-4 py-3.5 text-center">
                    {t("thPhoto")}
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    {t("thTitleSpecs")}
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    {t("thTypeMarket")}
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    {t("thPriceListing")}
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    {t("thAgentInCharge")}
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    {t("thStatus")}
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    {t("thPerformance")}
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center">
                    {t("thActions")}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-sm">
                {paginatedProperties.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                      Tidak ada listing yang sesuai dengan filter yang dipilih.
                    </td>
                  </tr>
                ) : (
                  paginatedProperties.map((prop) => {
                    const agentName = prop.agent?.name ?? t("companyListingAgent");
                    const initials = getInitials(agentName);
                    const canChangeStatus = !showOthers && getStatusOptions(prop, isAdmin).length > 0;
                    const isSale = prop.listing_type === "sale";
                    const isPrimary = prop.market_type === "primary";
                    const coverUrl = prop.cover_image?.url;
                    const publicUrl = prop.public_url || `/id/properties/${prop.slug}`;
                    return (
                      <tr key={prop.id} className="transition-colors hover:bg-slate-50/70">
                        {/* 1. FOTO */}
                        <td className="px-4 py-3.5 text-center">
                          <div className="relative mx-auto size-12 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200 sm:size-14">
                            {coverUrl ? (
                              <Image
                                unoptimized
                                src={coverUrl}
                                alt={prop.title}
                                fill
                                sizes="56px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-300">
                                <FaHouse className="size-5" aria-hidden />
                              </div>
                            )}
                          </div>
                        </td>

                        {/* 2. JUDUL & SPESIFIKASI */}
                        <td className="max-w-[280px] px-4 py-3.5">
                          {prop.status === "active" ? (
                            <NextLink
                              href={publicUrl}
                              className="line-clamp-1 text-xs font-bold text-slate-900 transition-colors hover:text-sky-600 sm:text-sm"
                            >
                              {prop.title}
                            </NextLink>
                          ) : (
                            <span className="line-clamp-1 block text-xs font-bold text-slate-900 sm:text-sm">
                              {prop.title}
                            </span>
                          )}
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                            <LuMapPin className="size-3 shrink-0 text-slate-400" aria-hidden />
                            <span className="truncate">
                              {prop.property_type.name_id} •{" "}
                              {prop.location.district || prop.location.city.name}
                            </span>
                          </p>
                        </td>

                        {/* 3. TIPE & PASAR */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {isSale ? (
                            <span className="inline-block rounded-md bg-[#0F172A] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase sm:text-[11px]">
                              {t("forSale")}
                            </span>
                          ) : (
                            <span className="inline-block rounded-md bg-[#0284C7] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase sm:text-[11px]">
                              {t("forRent")}
                            </span>
                          )}
                          <p
                            className={`mt-1 text-[11px] font-semibold ${isPrimary ? "text-sky-600" : "text-slate-400"}`}
                          >
                            {isPrimary ? t("marketPrimary") : t("marketSecondary")}
                          </p>
                        </td>

                        {/* 4. HARGA LISTING */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="font-display text-xs font-bold text-slate-900 sm:text-sm">
                            {formatPriceDisplay(prop.price, prop.listing_type, prop.rent_period)}
                          </span>
                        </td>

                        {/* 5. AGEN PENANGGUNG JAWAB */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[10px] font-bold text-sky-800 ring-1 ring-sky-200 sm:size-8 sm:text-xs">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-900">{agentName}</p>
                              <PropertyTakeoverLabel takeover={prop.takeover} />
                            </div>
                          </div>
                        </td>

                        {/* 6. STATUS (Interactive Dropdown Badge) */}
                        <td className="relative px-4 py-3.5 whitespace-nowrap">
                          <div className="relative inline-block text-left">
                            {!canChangeStatus ? (
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusBadgeStyle(prop.status)}`}
                              >
                                <span className={`size-1.5 rounded-full ${getStatusDotColor(prop.status)}`} />
                                {getStatusLabel(prop.status)}
                              </span>
                            ) : (
                              <button
                                type="button"
                                {...menuTrigger(prop.id, "badge")}
                                aria-label={`${t("actionChangeStatus")} · ${getStatusLabel(prop.status)}`}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-2xs transition-all hover:opacity-90 ${getStatusBadgeStyle(prop.status)}`}
                              >
                                <span className={`size-1.5 rounded-full ${getStatusDotColor(prop.status)}`} />
                                <span>{getStatusLabel(prop.status)}</span>
                                <LuChevronDown className="size-3 text-slate-400" aria-hidden />
                              </button>
                            )}
                          </div>
                        </td>

                        {/* 7. PERFORMA */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                              <LuEye className="size-3.5 text-slate-400" aria-hidden />
                              <span>{prop.view_count.toLocaleString("id-ID")}x</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                              <LuMessageSquare className="size-3.5 text-emerald-500" aria-hidden />
                              <span>
                                {prop.whatsapp_click_count} {t("waClicksText")}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 8. AKSI (Web, Edit, More) */}
                        <td className="relative px-4 py-3.5 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            <NextLink
                              href={`/properties/${prop.id}`}
                              className="rounded-lg px-2 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-50"
                            >
                              {t("listingDetails")}
                            </NextLink>
                            {!showOthers && (
                              <>
                                {/* 1. View in Web (hanya aktif jika status active) */}
                                {prop.status === "active" ? (
                                  <NextLink
                                    href={publicUrl}
                                    target="_blank"
                                    title={t("actionViewWeb")}
                                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                                  >
                                    <LuExternalLink className="size-3.5" aria-hidden />
                                  </NextLink>
                                ) : (
                                  <span
                                    title={`${t("actionViewWeb")} (${getStatusLabel(prop.status)})`}
                                    className="cursor-not-allowed rounded-lg p-1.5 text-slate-300"
                                  >
                                    <LuExternalLink className="size-3.5" aria-hidden />
                                  </span>
                                )}

                                {/* 2. Ubah status */}
                                {canChangeStatus && (
                                  <button
                                    type="button"
                                    {...menuTrigger(prop.id, "edit")}
                                    title={t("actionChangeStatus")}
                                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                                  >
                                    <LuPencil className="size-3.5" aria-hidden />
                                  </button>
                                )}

                                {isAdmin && (
                                  <PropertyDeleteButton property={prop} onDeleted={handlePropertyDeleted} />
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer: Item Info & Pagination matching mockup */}
        <div className="flex flex-col gap-3 border-t border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-medium text-slate-500">
            {t("showingPropertiesCount", {
              start: totalCount === 0 ? 0 : startIndex + 1,
              end: Math.min(startIndex + perPage, totalCount),
              total: totalCount,
            })}
          </p>

          {/* Numbered Pagination */}
          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white"
            >
              {t("prevPage")}
            </button>

            {Array.from({ length: totalPages }).map((_, idx) => {
              const pageNum = idx + 1;
              const isActive = pageNum === currentPage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`size-7 rounded-lg text-xs font-bold transition-all ${isActive ? "bg-[#0284C7] text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white"
            >
              {t("nextPage")}
            </button>
          </div>
        </div>
      </div>

      {!showOthers && openMenu && menuProperty && statusOptions.length > 0 && (
        <PropertyMenuPopover
          anchor={openMenu.anchor}
          align={openMenu.trigger === "badge" ? "start" : "end"}
          label={t("actionChangeStatus")}
          onClose={closeMenu}
        >
          {statusOptions.map((status) => (
            <button
              key={status}
              type="button"
              role="menuitemradio"
              aria-checked={status === menuProperty.status}
              tabIndex={-1}
              onClick={() => {
                if (status === menuProperty.status) {
                  openMenu.anchor.focus({ preventScroll: true });
                  closeMenu();
                } else {
                  void handleUpdateStatus(menuProperty.id, status);
                }
              }}
              className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-medium transition-colors hover:bg-slate-50 ${status === menuProperty.status ? "bg-sky-50/50 font-bold text-sky-600" : "text-slate-700"}`}
            >
              <span className={`size-1.5 rounded-full ${getStatusDotColor(status)}`} />
              <span>{getStatusLabel(status)}</span>
            </button>
          ))}
        </PropertyMenuPopover>
      )}
    </div>
  );
}

const deleteConfirmation = "HAPUS";

interface Props {
  property: Pick<DashboardProperty, "id" | "title">;
  onDeleted: (id: string) => void;
}

function PropertyDeleteButton({ property, onDeleted }: Props) {
  const t = useTranslations("dashboard");
  const headingId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);
  const confirmed = confirmation.trim() === deleteConfirmation;
  function open() {
    setConfirmation("");
    setFailed(false);
    dialog.current?.showModal();
    input.current?.focus();
  }
  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmed || deleting) return;
    setFailed(false);
    setDeleting(true);
    try {
      await deleteDashboardProperty(property.id);
      dialog.current?.close();
      onDeleted(property.id);
    } catch {
      setFailed(true);
    } finally {
      setDeleting(false);
    }
  }
  return (
    <>
      <button
        type="button"
        onClick={open}
        title={t("actionDelete")}
        aria-label={t("deleteListingActionLabel", { title: property.title })}
        className="rounded-lg p-1.5 text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
      >
        <LuTrash2 className="size-3.5" aria-hidden />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={headingId}
        onCancel={(event) => {
          if (deleting) event.preventDefault();
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-left whitespace-normal shadow-xl backdrop:bg-slate-900/55 sm:p-6"
      >
        <form onSubmit={remove} className="space-y-4">
          <div>
            <h2 id={headingId} className="font-display text-lg font-bold text-slate-900">
              {t("deleteListingActionLabel", { title: property.title })}
            </h2>
          </div>
          <label className="block text-sm font-semibold text-slate-700">
            {t("deleteListingConfirmation", { keyword: deleteConfirmation })}
            <input
              ref={input}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              disabled={deleting}
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5"
            />
          </label>
          {failed && (
            <p role="alert" className="text-sm text-rose-700">
              {t("deleteListingFailed")}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => dialog.current?.close()}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {t("cancel")}
            </button>
            <button
              type="submit"
              disabled={!confirmed || deleting}
              className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
            >
              {t(deleting ? "deleteListingPending" : "actionDelete")}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

const PropertyMenuId = "property-listing-menu";

type Alignment = "start" | "end";

function getPropertyMenuPosition(
  anchor: Pick<DOMRect, "top" | "right" | "bottom" | "left">,
  menu: {
    width: number;
    height: number;
  },
  viewport: {
    width: number;
    height: number;
  },
  align: Alignment,
) {
  const gap = 6;
  const margin = 8;
  const spaceBelow = viewport.height - anchor.bottom - gap - margin;
  const spaceAbove = anchor.top - gap - margin;
  const placeAbove = menu.height > spaceBelow && spaceAbove > spaceBelow;
  const maxHeight = Math.max(0, placeAbove ? spaceAbove : spaceBelow);
  const requestedLeft = align === "end" ? anchor.right - menu.width : anchor.left;
  return {
    top: placeAbove ? anchor.top - gap - Math.min(menu.height, maxHeight) : anchor.bottom + gap,
    left: Math.max(margin, Math.min(requestedLeft, viewport.width - menu.width - margin)),
    maxHeight,
  };
}

interface PropertyMenuPopoverProps {
  anchor: HTMLButtonElement;
  align: Alignment;
  label: string;
  onClose: () => void;
  children: ReactNode;
}

function PropertyMenuPopover({ anchor, align, label, onClose, children }: PropertyMenuPopoverProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const position = () => {
      menu.style.maxHeight = "";
      const { top, left, maxHeight } = getPropertyMenuPosition(
        anchor.getBoundingClientRect(),
        { width: menu.offsetWidth, height: menu.offsetHeight },
        { width: document.documentElement.clientWidth, height: window.innerHeight },
        align,
      );
      menu.style.maxHeight = `${maxHeight}px`;
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
      menu.style.visibility = "visible";
    };
    function closeOnOutsidePress(event: PointerEvent) {
      if (event.target instanceof Node && !anchor.contains(event.target) && !menu?.contains(event.target)) {
        onClose();
      }
    }
    function closeOnScroll(event: Event) {
      if (!(event.target instanceof Node && menu?.contains(event.target))) {
        onClose();
      }
    }
    position();
    const initialItem = menu.querySelector<HTMLButtonElement>('[aria-checked="true"], [role="menuitem"]');
    (initialItem ?? menu.querySelector("button"))?.focus({ preventScroll: true });
    document.addEventListener("pointerdown", closeOnOutsidePress);
    window.addEventListener("scroll", closeOnScroll, { capture: true, passive: true });
    window.addEventListener("resize", position);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      window.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", position);
    };
  }, [anchor, align, onClose]);
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") event.preventDefault();
      anchor.focus({ preventScroll: true });
      onClose();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
    );
    if (!buttons.length) return;
    const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex = 0;
    if (event.key === "End") {
      nextIndex = buttons.length - 1;
    } else if (event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % buttons.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = currentIndex <= 0 ? buttons.length - 1 : currentIndex - 1;
    }
    buttons[nextIndex]?.focus({ preventScroll: true });
  }
  return createPortal(
    <div
      ref={menuRef}
      id={PropertyMenuId}
      role="menu"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className="invisible fixed z-50 w-36 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg ring-1 ring-black/5"
    >
      {children}
    </div>,
    document.body,
  );
}

function PropertyTakeoverLabel({ takeover }: { takeover?: PropertyTakeover | null }) {
  const t = useTranslations("dashboard");
  const format = useFormatter();
  if (!takeover) return null;
  const date = format.dateTime(new Date(takeover.exited_at ?? takeover.taken_over_at), {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  });
  return (
    <p className="text-xs whitespace-normal text-slate-600">
      {t("propertyTakenOver", { name: takeover.original_agent.name, date })}
    </p>
  );
}
