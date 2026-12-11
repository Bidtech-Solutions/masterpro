"use client";

import { apiRequest } from "@/lib/api/client";
import type { AgentOption } from "@/types/agent";
import type { SaleDetail, SaleInput, SalePreview } from "@/types/sale";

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
