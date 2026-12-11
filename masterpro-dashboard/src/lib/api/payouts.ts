import { listCommissionEntries, type CommissionEntry, type CommissionKind } from "@/lib/api/commissions";
import type { Payout, PayoutInput } from "@/types/payout";

import { apiRequest, apiRequestEnvelope, refreshSession, type RequestOptions } from "./client";
import { saveDownload } from "./download";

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
