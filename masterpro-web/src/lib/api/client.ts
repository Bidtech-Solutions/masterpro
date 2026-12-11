"use client";

import type { ApiResponse } from "@/types/api";

import { ApiError } from "./errors";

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
