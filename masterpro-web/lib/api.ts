"use client";

import { site } from "@/lib/config";

// ───── tipe respons ─────

/** Envelope respons API (docs/API.md §3). */
export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface FieldError {
  field: string;
  code: string;
  message: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: FieldError[];
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiFailure {
  success: false;
  error: ApiErrorBody;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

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

// ───── client ─────

/**
 * Klien API untuk browser pada website publik: event publik (view / whatsapp_click, API.md §7.4) dan
 * sesi tombol akun di header. Cookie sesi hanya ada di host dashboard, jadi permintaan sesi dikirim ke
 * sana dengan `dashboard: true` (PRD §10.1).
 */

const BASE = "/api/v1";

export interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  signal?: AbortSignal;
  /** Kirim ke host dashboard beserta cookie sesinya. */
  dashboard?: boolean;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const url = new URL(`${BASE}${path}`, opts.dashboard ? site.dashboardUrl : window.location.origin);
  const res = await fetch(url, {
    method: opts.method ?? "GET",
    signal: opts.signal,
    credentials: opts.dashboard ? "include" : "same-origin",
    headers: {
      Accept: "application/json",
      ...(opts.dashboard && opts.method === "POST" ? { "X-Requested-With": "XMLHttpRequest" } : {}),
      ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });

  if (res.status === 204 || res.status === 202) return undefined as T;
  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (res.ok && body?.success) return body.data;

  const error = body && !body.success ? body.error : { code: "INTERNAL_ERROR", message: res.statusText };
  const retryAfter = Number(res.headers.get("Retry-After")) || undefined;
  throw new ApiError(res.status, error, retryAfter);
}

/** Mencatat interaksi publik (view / whatsapp_click) secara non-blocking (API.md §7.4). */
export function trackPropertyEvent(slug: string, type: "view" | "whatsapp_click"): void {
  if (typeof window === "undefined" || !slug) return;
  void apiRequest(`/public/properties/${encodeURIComponent(slug)}/events`, {
    method: "POST",
    body: { type },
  }).catch(() => {});
}

// ───── sesi dashboard ─────

/** Akun yang sedang login di dashboard (API.md §8.5). */
export interface SessionUser {
  name: string;
  role: "admin" | "agent";
  avatar_url: string | null;
}

const getSession = () =>
  apiRequest<{ user: SessionUser | null; can_refresh: boolean }>("/auth/session", { dashboard: true });

const refreshSession = () => apiRequest("/auth/refresh", { method: "POST", dashboard: true });

/** Akun yang sedang login, atau null. Token access yang habis diperbarui sekali. */
export async function fetchSessionUser(): Promise<SessionUser | null> {
  try {
    const session = await getSession();
    if (session.user || !session.can_refresh) return session.user;
    // Gagal karena tab lain baru saja memperbarui sesi bukan masalah: status dibaca ulang.
    await refreshSession().catch(() => {});
    return (await getSession()).user;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
}

/** Keluar dari dashboard. Token access yang habis diperbarui dulu agar sesi benar-benar dicabut. */
export async function logoutSession(): Promise<void> {
  const logout = () => apiRequest("/auth/logout", { method: "POST", dashboard: true });
  try {
    await logout();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    if (await fetchSessionUser()) await logout();
  }
}
