"use client";

import { apiRequest, apiRequestEnvelope, type RequestOptions } from "@/lib/api/client";
import type { DashboardProperty, DashboardPropertyDetail } from "@/types/property";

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
