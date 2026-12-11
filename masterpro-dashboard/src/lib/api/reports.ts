import type { CommissionReport } from "@/types/report";

import { apiRequest } from "./client";

export function getCommissionReport(
  query: { from: string; to: string; agent_id: string },
  signal: AbortSignal,
) {
  return apiRequest<CommissionReport>("/reports/commissions", { query, signal });
}
