"use client";

import {
  LuBuilding2,
  LuChevronRight,
  LuFileText,
  LuHistory,
  LuLayoutDashboard,
  LuLogOut,
  LuMenu,
  LuNetwork,
  LuUserCog,
  LuUsers,
  LuWallet,
  LuX,
} from "react-icons/lu";

import Image from "next/image";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";

import { dashboardNav, site } from "@/lib/config";
import { AuthContext, useAuth } from "@/lib/auth";
import { apiRequest, isApiError, notifyAuthChange, subscribeAuthChange } from "@/lib/api";
import type { User } from "@/types/user";
import { cn } from "@/lib/utils";
import type { DashboardSummaryResponse } from "@/types/dashboard";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(
    () =>
      apiRequest<User>("/auth/me").then(
        (u) => {
          setUser(u);
          setLoading(false);
        },
        (err: unknown) => {
          setLoading(false);
          if (isApiError(err) && err.status === 401) {
            setUser(null);
            router.replace(`/login?next=${encodeURIComponent(pathname)}&expired=1`);
            return;
          }
          throw err;
        },
      ),
    [pathname, router],
  );

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loading && user?.role === "agent") {
      if (pathname.startsWith("/users") || pathname.startsWith("/agents")) {
        router.replace("/home");
      }
    }
  }, [loading, pathname, router, user]);

  useEffect(() => {
    const unsubscribe = subscribeAuthChange((event) => {
      if (event === "LOGOUT") {
        setUser(null);
        router.replace("/login");
      } else if (event === "LOGIN") {
        void reload();
      }
    });

    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        void reload();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);

    return () => {
      unsubscribe();
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
    };
  }, [reload, router]);

  const logout = useCallback(async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      notifyAuthChange("LOGOUT");
      router.replace("/login");
    }
  }, [router]);

  const value = useMemo(() => ({ user, loading, logout, reload }), [user, loading, logout, reload]);
  return (
    <AuthContext.Provider value={value}>
      <DashboardShell>{children}</DashboardShell>
    </AuthContext.Provider>
  );
}

const icons: Record<(typeof dashboardNav)[number]["label"], ComponentType<{ className?: string }>> = {
  overview: LuLayoutDashboard,
  properties: LuBuilding2,
  commissions: LuWallet,
  network: LuNetwork,
  invoices: LuFileText,
  audit: LuHistory,
  agents: LuUsers,
  users: LuUserCog,
};

/** Kerangka dashboard (DESIGN.md §6.8): sidebar dark navy + badge pill + profile footer */
function DashboardShell({ children }: { children: ReactNode }) {
  const t = useTranslations("dashboard");
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [badgeCounts, setBadgeCounts] = useState<{ properties?: number; agents?: number }>({});

  useEffect(() => {
    let mounted = true;
    async function loadSummaryCounts() {
      try {
        const summary = await apiRequest<DashboardSummaryResponse>("/dashboard/summary");
        if (mounted && summary) {
          setBadgeCounts({
            properties: summary.properties?.total ?? 0,
            agents: summary.agents?.total ?? summary.agents?.active ?? 0,
          });
        }
      } catch {
        // Fallback silently if not logged in or network error
      }
    }

    void loadSummaryCounts();

    const handleRefresh = () => {
      void loadSummaryCounts();
    };
    window.addEventListener("masterpro-summary-refresh", handleRefresh);

    return () => {
      mounted = false;
      window.removeEventListener("masterpro-summary-refresh", handleRefresh);
    };
  }, [pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-body-sm text-slate-500">
        {t("loading")}
      </div>
    );
  }

  const items = dashboardNav.filter((i) => (i.roles as readonly string[]).includes(user.role));

  const roleText = user.role === "admin" ? t("superAdmin") : t("roleAgent");

  return (
    <div className="flex min-h-dvh bg-slate-50 text-slate-800">
      {/* Mobile Topbar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-navy-800 bg-[#071529] px-4 text-white lg:hidden">
        <NextLink href="/home" className="flex items-center gap-2">
          <Image
            src={site.logoWhite}
            alt={site.name}
            width={1640}
            height={500}
            sizes="150px"
            className="h-9 w-auto object-contain"
            priority
          />
        </NextLink>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="rounded-lg p-2 text-slate-300 hover:bg-[#132A4A] hover:text-white"
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? (
            <LuX className="size-6" aria-hidden />
          ) : (
            <LuMenu className="size-6" aria-hidden />
          )}
        </button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-dvh w-64 flex-col bg-[#071529] text-slate-300 transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:flex lg:translate-x-0",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Brand Header */}
        <div className="flex h-20 items-center px-6">
          <NextLink href="/home" className="flex items-center gap-2">
            <Image
              src={site.logoWhite}
              alt={site.name}
              width={1640}
              height={500}
              sizes="180px"
              className="h-10 w-auto object-contain"
              priority
            />
          </NextLink>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-2">
          <ul className="space-y-1.5">
            {items.map((item) => {
              const Icon = icons[item.label];
              const active = item.href === "/home" ? pathname === item.href : pathname.startsWith(item.href);
              const badge =
                item.label === "properties"
                  ? badgeCounts.properties
                  : item.label === "agents"
                    ? badgeCounts.agents
                    : undefined;

              return (
                <li key={item.href}>
                  <NextLink
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all",
                      active
                        ? "bg-[#132A4A] text-white shadow-xs"
                        : "text-slate-300 hover:bg-[#0E223D] hover:text-white",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={cn(
                          "size-5 transition-colors",
                          active ? "text-[#38BDF8]" : "text-slate-400 group-hover:text-slate-200",
                        )}
                        aria-hidden
                      />
                      <span>{t(`menu.${item.label}`)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {badge !== undefined && (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                            active ? "bg-[#1E3E6B] text-[#7DD3FC]" : "bg-[#162D4E] text-[#38BDF8]",
                          )}
                        >
                          {badge}
                        </span>
                      )}
                      {active && <LuChevronRight className="size-4 text-sky-400/80" aria-hidden />}
                    </div>
                  </NextLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* User Profile Footer: foto & nama akun membuka halaman Akun Saya (menggantikan menu Akun Saya) */}
        <div className="border-t border-[#122543] p-4">
          <div
            className={cn(
              "flex items-center justify-between gap-2 rounded-lg p-2.5 transition-colors",
              pathname.startsWith("/account") ? "bg-[#132A4A]" : "bg-[#0C1E36]",
            )}
          >
            <NextLink
              href="/account"
              onClick={() => setMobileMenuOpen(false)}
              aria-label={t("openAccount")}
              aria-current={pathname.startsWith("/account") ? "page" : undefined}
              className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-md"
            >
              <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-sky-100 text-sm font-bold text-sky-800 ring-2 ring-slate-600 transition group-hover:ring-sky-400">
                {user.avatar_url ? (
                  <Image unoptimized src={user.avatar_url} alt="" fill sizes="40px" className="object-cover" />
                ) : (
                  <span aria-hidden>{initials(user.name)}</span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm leading-tight font-bold text-white group-hover:text-sky-200">
                  {user.name}
                </span>
                <span className="block truncate text-xs text-slate-400">{roleText}</span>
              </span>
            </NextLink>

            <button
              type="button"
              onClick={() => void logout()}
              title={t("logout")}
              aria-label={t("logout")}
              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-[#162D4E] hover:text-white"
            >
              <LuLogOut className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pt-16 lg:pt-0">
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

/** Inisial nama untuk avatar tanpa foto, mis. "Admin MasterPro" → "AM". */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
