import { apiRequest, apiRequestEnvelope, type RequestOptions } from "./client";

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
