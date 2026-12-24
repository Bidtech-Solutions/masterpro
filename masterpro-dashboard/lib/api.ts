"use client";

import type { ApiErrorBody, ApiResponse, ApiSuccess, FieldError } from "@/types/api";
import type {
  Agent,
  AgentExitPreview,
  AgentOption,
  NetworkSummary,
  Payout,
  PayoutInput,
} from "@/types/agent";
import type {
  Availability,
  CommissionScheme,
  DashboardProperty,
  DashboardPropertyDetail,
  Facility,
  Visibility,
} from "@/types/property";

// ───── errors ─────

/** Error dari API dengan kode stabil (docs/API.md §3.3). Tampilkan pesan berdasarkan `code`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: FieldError[];
  readonly retryAfter?: number;

  constructor(status: number, body: ApiErrorBody, retryAfter?: number) {
    super(body.message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.details = body.details ?? [];
    this.retryAfter = retryAfter;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

// ───── client ─────

/**
 * Klien API untuk browser (dashboard). Sesi memakai cookie HttpOnly (API.md §2):
 * - selalu `credentials: "include"` + header `X-Requested-With` (CSRF, API.md §2.2)
 * - 401 TOKEN_EXPIRED → satu kali POST /auth/refresh (single-flight) lalu ulangi request
 */

const BASE = "/api/v1";
const AUTH_CHANNEL = "mp_auth_sync";

export type AuthSyncEvent = "LOGIN" | "LOGOUT";

/** Mengirim sinyal perubahan status autentikasi ke seluruh tab di browser yang sama. */
export function notifyAuthChange(event: AuthSyncEvent): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
  try {
    const ch = new BroadcastChannel(AUTH_CHANNEL);
    ch.postMessage(event);
    ch.close();
  } catch {
    // Abaikan bila BroadcastChannel tidak didukung
  }
}

/** Mendengarkan perubahan status autentikasi dari tab lain di browser yang sama. */
export function subscribeAuthChange(listener: (event: AuthSyncEvent) => void): () => void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return () => {};
  try {
    const ch = new BroadcastChannel(AUTH_CHANNEL);
    ch.onmessage = (e: MessageEvent<AuthSyncEvent>) => {
      if (e.data === "LOGIN" || e.data === "LOGOUT") {
        listener(e.data);
      }
    };
    return () => ch.close();
  } catch {
    return () => {};
  }
}

let refreshing: Promise<boolean> | null = null;

/** Memperbarui sesi. Mengembalikan false bila sesi benar-benar tidak valid. */
export function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${BASE}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
  idempotencyKey?: string;
  /** Internal: cegah loop refresh. */
  retried?: boolean;
}

export async function apiRequest<T>(path: string, opts?: RequestOptions): Promise<T> {
  const result = await apiRequestEnvelope<T>(path, opts);
  return result?.data as T;
}

export async function apiRequestEnvelope<T>(
  path: string,
  opts: RequestOptions = {},
): Promise<ApiSuccess<T> | undefined> {
  const url = new URL(`${BASE}${path}`, window.location.origin);
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const isForm = typeof FormData !== "undefined" && opts.body instanceof FormData;
  const res = await fetch(url, {
    method: opts.method ?? "GET",
    credentials: "include",
    signal: opts.signal,
    headers: {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey } : {}),
      ...(opts.body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
    },
    body: opts.body === undefined ? undefined : isForm ? (opts.body as FormData) : JSON.stringify(opts.body),
  });

  if (res.status === 204 || res.status === 202) return undefined;
  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (res.ok && body?.success) return body;

  const error = body && !body.success ? body.error : { code: "INTERNAL_ERROR", message: res.statusText };
  if (res.status === 401 && error.code === "TOKEN_EXPIRED" && !opts.retried && (await refreshSession())) {
    return apiRequestEnvelope<T>(path, { ...opts, retried: true });
  }
  const retryAfter = Number(res.headers.get("Retry-After")) || undefined;
  throw new ApiError(res.status, error, retryAfter);
}

// ───── download ─────

export async function saveDownload(response: Response, fallbackFilename: string): Promise<void> {
  const disposition = response.headers.get("Content-Disposition");
  const filename = disposition?.match(/filename="?([^";]+)"?/)?.[1] ?? fallbackFilename;
  const blobUrl = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

// ───── agents ─────

export function previewAgentExit(id: string, exitedAt: string, signal?: AbortSignal) {
  return apiRequest<AgentExitPreview>(`/agents/${encodeURIComponent(id)}/exit/preview`, {
    method: "POST",
    body: { exited_at: exitedAt },
    signal,
  });
}

export function confirmAgentExit(id: string, preview: AgentExitPreview, reason: string) {
  return apiRequest<Agent>(`/agents/${encodeURIComponent(id)}/exit`, {
    method: "POST",
    body: { exited_at: preview.exited_at, reason, confirm: true, preview_key: preview.preview_key },
  });
}

export function listAgents(query: RequestOptions["query"], signal?: AbortSignal) {
  return apiRequestEnvelope<Agent[]>("/agents", { query, signal });
}

export async function listAgentDirectory(signal: AbortSignal): Promise<Agent[]> {
  const agents: Agent[] = [];
  let page = 1;
  while (true) {
    const result = await listAgents({ page, per_page: 100, sort: "name" }, signal);
    agents.push(...(result?.data ?? []));
    if (page >= (result?.meta?.total_pages ?? 1)) return agents;
    page += 1;
  }
}

// ───── commissions ─────

export const commissionKinds = ["listing", "closing", "referral", "sharing"] as const;
export const commissionStatuses = ["unpaid", "paid", "forfeited"] as const;

export type CommissionKind = (typeof commissionKinds)[number];
type CommissionStatus = (typeof commissionStatuses)[number];
type Balance = { unpaid: number; paid: number };

export type CommissionSummary = {
  by_kind: Record<CommissionKind, Balance>;
  totals: Balance;
};

export type CommissionEntry = {
  id: string;
  sale_id: string;
  property: { id: string; code: string; title: string };
  side: "listing" | "closing";
  kind: CommissionKind;
  amount: number;
  status: CommissionStatus;
  payout_id: string | null;
  sold_at: string;
};

export function getCommissionSummary(agentId: string, signal: AbortSignal) {
  return apiRequest<CommissionSummary>("/commissions/summary", { query: { agent_id: agentId }, signal });
}

export function listCommissionEntries(query: RequestOptions["query"], signal: AbortSignal) {
  return apiRequestEnvelope<CommissionEntry[]>("/commissions/entries", { query, signal });
}

// ───── export ─────

export interface PropertyExportParams {
  q?: string;
  status?: string;
  listing_type?: string;
  market_type?: string;
  property_type?: string;
  city?: string;
  agent_id?: string;
  min_price?: number;
  max_price?: number;
  created_from?: string;
  created_to?: string;
  sort?: string;
}

/**
 * Mengunduh laporan Excel data properti resmi (API.md §12.10 & PRD §6.6).
 * Menggunakan fetch -> blob agar pesan error JSON dari server dapat ditangkap.
 */
export async function downloadPropertiesExcel(params: PropertyExportParams = {}): Promise<void> {
  const url = new URL("/api/v1/properties/export", window.location.origin);

  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== "" && val !== "all") {
      url.searchParams.set(key, String(val));
    }
  }

  const response = await fetch(url.toString(), {
    method: "GET",
    credentials: "include",
    headers: {
      "X-Requested-With": "XMLHttpRequest",
    },
  });

  if (!response.ok) {
    const errorJson = await response.json().catch(() => null);
    const errorMsg =
      errorJson?.error?.message ||
      (response.status === 422
        ? "Jumlah baris melebihi batas 10.000 atau filter tidak valid"
        : `Gagal mengunduh laporan (${response.status})`);
    throw new Error(errorMsg);
  }

  await saveDownload(response, "masterpro-properti.xlsx");
}

// ───── network ─────

export function getNetwork(agentId: string | undefined, signal: AbortSignal) {
  const path = agentId ? `/agents/${encodeURIComponent(agentId)}/network` : "/network/me";
  return apiRequest<NetworkSummary>(path, { signal });
}

// ───── payouts ─────

export function recordPayout(input: PayoutInput, idempotencyKey: string) {
  return apiRequest<Payout>("/payouts", { method: "POST", body: input, idempotencyKey });
}

export function listPayouts(query: RequestOptions["query"], signal: AbortSignal) {
  return apiRequestEnvelope<Payout[]>("/payouts", { query, signal });
}

export async function downloadInvoicePDF(payout: Pick<Payout, "id" | "invoice_no">) {
  const request = () =>
    fetch(`/api/v1/payouts/${encodeURIComponent(payout.id)}/invoice.pdf`, {
      credentials: "include",
      headers: { Accept: "application/pdf", "X-Requested-With": "XMLHttpRequest" },
    });
  let response = await request();
  if (response.status === 401) {
    const body = await response.json().catch(() => null);
    if (body?.error?.code === "TOKEN_EXPIRED" && (await refreshSession())) response = await request();
  }
  if (!response.ok || response.headers.get("Content-Type")?.split(";")[0] !== "application/pdf") {
    throw new Error("Invoice PDF download failed");
  }
  await saveDownload(response, `${payout.invoice_no.replaceAll("/", "-")}.pdf`);
}

export async function listPayableEntries(agentId: string, kind: CommissionKind, signal: AbortSignal) {
  const entries: CommissionEntry[] = [];
  let page = 1;
  while (true) {
    const result = await listCommissionEntries(
      { agent_id: agentId, kind, status: "unpaid", per_page: 100, page },
      signal,
    );
    entries.push(...(result?.data ?? []));
    if (page >= (result?.meta?.total_pages ?? 1)) return entries;
    page += 1;
  }
}

// ───── properties ─────

export function listAgentListings(id: string, exited: boolean) {
  return apiRequest<DashboardProperty[]>("/properties", {
    query: {
      agent_id: id,
      per_page: 100,
      takeover: exited || undefined,
      status: exited ? "sold,rented" : undefined,
    },
  });
}

export function deleteDashboardProperty(id: string) {
  return apiRequest<void>(`/properties/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function listOtherProperties(query: RequestOptions["query"], signal: AbortSignal) {
  const result = await apiRequestEnvelope<DashboardProperty[]>("/properties", {
    query: { ...query, scope: "others" },
    signal,
  });
  return { items: result?.data ?? [], total: result?.meta?.total ?? 0 };
}

export function getDashboardProperty(id: string, signal: AbortSignal) {
  return apiRequest<DashboardPropertyDetail>(`/properties/${encodeURIComponent(id)}`, { signal });
}

export function updateOwnerContact(id: string, ownerName: string, ownerPhone: string) {
  return apiRequest<DashboardPropertyDetail>(`/properties/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { owner_name: ownerName.trim() || null, owner_phone: ownerPhone.trim() || null },
  });
}

export type PropertyPatch = Record<string, unknown>;

export function createPropertyDraft(
  body: { listing_type?: string; market_type?: string; property_type_id?: number } = {},
) {
  return apiRequest<DashboardPropertyDetail>("/properties/draft", { method: "POST", body });
}

export function patchProperty(id: string, body: PropertyPatch, signal?: AbortSignal) {
  return apiRequest<DashboardPropertyDetail>(`/properties/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body,
    signal,
  });
}

/** Daftar fasilitas properti (API.md §7.6), urut `sort_order`. */
export function listFacilities(signal: AbortSignal) {
  return apiRequest<Facility[]>("/public/facilities", { signal });
}

export function publishProperty(id: string) {
  return apiRequest<DashboardPropertyDetail>(`/properties/${encodeURIComponent(id)}/publish`, {
    method: "POST",
  });
}

export function setPropertyVisibility(id: string, visibility: Visibility) {
  return apiRequest<DashboardPropertyDetail>(`/properties/${encodeURIComponent(id)}/visibility`, {
    method: "PATCH",
    body: { visibility },
  });
}

export function setPropertyAvailability(id: string, availability: Availability) {
  return apiRequest<DashboardPropertyDetail>(`/properties/${encodeURIComponent(id)}/availability`, {
    method: "PATCH",
    body: { availability, confirm: true },
  });
}

export function getCommissionDefaults(signal?: AbortSignal) {
  return apiRequest<CommissionScheme>("/commission/defaults", { signal });
}

export function updateCommissionScheme(id: string, scheme: CommissionScheme) {
  return apiRequest<CommissionScheme>(`/properties/${encodeURIComponent(id)}/commission-scheme`, {
    method: "PATCH",
    body: scheme,
  });
}

export function updateFieldPrivacy(id: string, privateFields: string[]) {
  return apiRequest<DashboardPropertyDetail>(`/properties/${encodeURIComponent(id)}/field-privacy`, {
    method: "PATCH",
    body: { private_fields: privateFields },
  });
}

export function uploadPropertyImages(id: string, files: File[]) {
  const form = new FormData();
  for (const file of files) form.append("files", file);
  return apiRequest<{ uploaded: unknown[]; failed: { filename: string; code: string; message: string }[] }>(
    `/properties/${encodeURIComponent(id)}/images`,
    { method: "POST", body: form },
  );
}

export function reorderPropertyImages(id: string, order: string[], coverImageId: string) {
  return apiRequest<unknown>(`/properties/${encodeURIComponent(id)}/images`, {
    method: "PATCH",
    body: { order, cover_image_id: coverImageId },
  });
}

export function deletePropertyImage(id: string, imageId: string) {
  return apiRequest<void>(`/properties/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`, {
    method: "DELETE",
  });
}

// ───── audit trail ─────

export interface AuditItem {
  id: number;
  action: string;
  entity_type: string;
  entity_id: string | null;
  entity_label: string | null;
  actor: { id: string; name: string } | null;
  changes: unknown;
  ip_address: string | null;
  created_at: string;
}

export async function listAuditLogs(query: RequestOptions["query"], signal: AbortSignal) {
  const result = await apiRequestEnvelope<AuditItem[]>("/audit-logs", { query, signal });
  return {
    items: result?.data ?? [],
    total: result?.meta?.total ?? 0,
    totalPages: result?.meta?.total_pages ?? 1,
  };
}

export async function listPropertyAudit(id: string, query: RequestOptions["query"], signal: AbortSignal) {
  const result = await apiRequestEnvelope<AuditItem[]>(`/properties/${encodeURIComponent(id)}/audit`, {
    query,
    signal,
  });
  return {
    items: result?.data ?? [],
    total: result?.meta?.total ?? 0,
    totalPages: result?.meta?.total_pages ?? 1,
  };
}

// ───── reports ─────

export function getCommissionReport(
  query: { from: string; to: string; agent_id: string },
  signal: AbortSignal,
) {
  return apiRequest<CommissionReport>("/reports/commissions", { query, signal });
}

// ───── sales ─────

function salePath(id: string) {
  return `/properties/${encodeURIComponent(id)}/sale`;
}

export function getClosingAgents(signal: AbortSignal) {
  return apiRequest<AgentOption[] | null>("/agents/options", { query: { status: "active" }, signal });
}

export function getPropertySale(propertyId: string, signal: AbortSignal) {
  return apiRequest<SaleDetail>(salePath(propertyId), { signal });
}

export function previewPropertySale(propertyId: string, input: SaleInput) {
  return apiRequest<SalePreview>(`${salePath(propertyId)}/preview`, { method: "POST", body: input });
}

export function confirmPropertySale(propertyId: string, input: SaleInput, preview: SalePreview) {
  return apiRequest<SaleDetail>(salePath(propertyId), {
    method: "POST",
    body: {
      ...input,
      expected_price: preview.price_snapshot,
      preview_key: preview.preview_key,
      confirm: true,
    },
  });
}

// ───── simulator ─────

/** Simulator komisi publik (B9). Seluruh angka dihitung backend; frontend hanya menampilkan. */
export function simulateCommission(query: SimulatorQuery, signal: AbortSignal) {
  return apiRequest<CommissionSimulation>("/public/commission/simulate", { query, signal });
}

// ───── tipe: report ─────

/** Respons GET /reports/commissions (API.md §18). Semua nominal integer rupiah. */
export type CommissionReport = {
  period: { from: string; to: string };
  sales_count: number;
  gross_commission: number;
  company_net_revenue: number;
  company_side_revenue: number;
  company_revenue: number;
  paid_out: { agent: number; referral: number; sharing: number };
  as_of: {
    date: string;
    commission_payable: { agent: number; referral: number; total: number };
    sharing_balance_held: number;
    forfeited_to_company: number;
  };
};

// ───── tipe: sale ─────

export interface SaleAgent {
  id: string;
  agent_code: string;
  name: string;
}

export interface SaleSummary {
  id: string;
  sold_at: string;
  price_snapshot: number;
}

export type SaleSide = "listing" | "closing";
export type SaleEntryKind = "agent" | "referral" | "sharing" | "company_net" | "company_side";

export interface SalePreview {
  price_snapshot: number;
  gross_commission: number;
  preview_key: string;
  sides: {
    side: SaleSide;
    amount: number;
    agent: SaleAgent | null;
    leader: SaleAgent | null;
    entries: {
      kind: SaleEntryKind;
      beneficiary: { type: "agent" | "company"; agent_id: string | null };
      amount: number;
    }[];
  }[];
  warnings: { code: "LISTING_AGENT_EXITED" | "NO_LEADER" }[];
}

export interface SaleDetail extends SaleSummary {
  gross_commission: number;
  listing_agent: SaleAgent | null;
  listing_leader: SaleAgent | null;
  closing_agent: SaleAgent | null;
  closing_leader: SaleAgent | null;
  entries: { id: string; side: SaleSide; kind: SaleEntryKind; agent_id: string | null; amount: number }[];
}

export interface SaleInput {
  closing_agent_id: string | null;
  sold_at: string;
}

// ───── tipe: simulator ─────

/** Respons GET /public/commission/simulate (API.md §7.10). Semua nominal integer rupiah. */
export type SimulatorWorkedBy = "agent" | "company";

export type SimulatorSide = {
  side: "listing" | "closing";
  amount: number;
  worked_by: SimulatorWorkedBy;
  agent: number;
  company_net: number;
  company_side: number;
  referral: number;
  sharing: number;
};

export type CommissionSimulation = {
  price: number;
  gross_commission: number;
  rates: {
    gross_percent: number;
    listing_side_percent: number;
    closing_side_percent: number;
    agent_percent: number;
    company_percent: number;
    referral_percent: number;
    sharing_percent: number;
  };
  sides: SimulatorSide[];
  totals: { agent: number; company: number; referral: number; sharing: number };
};

export type SimulatorQuery = {
  price: number;
  listing_by: SimulatorWorkedBy;
  closing_by: SimulatorWorkedBy;
  listing_has_leader: boolean;
  closing_has_leader: boolean;
};
