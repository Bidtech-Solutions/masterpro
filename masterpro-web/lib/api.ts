"use client";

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
 * Klien API untuk browser pada website publik. Hanya dipakai untuk event publik (view / whatsapp_click,
 * API.md §7.4); website tidak memiliki sesi login (sesi ada di aplikasi dashboard, PRD §10.1).
 */

const BASE = "/api/v1";

export interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const url = new URL(`${BASE}${path}`, window.location.origin);
  const res = await fetch(url, {
    method: opts.method ?? "GET",
    signal: opts.signal,
    headers: {
      Accept: "application/json",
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
