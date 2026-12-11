import type { CommissionKind } from "@/lib/api/commissions";

export type Payout = {
  id: string;
  agent: { id: string; agent_code: string; name: string };
  kind: CommissionKind;
  amount: number;
  paid_at: string;
  method: string;
  note: string;
  invoice_no: string;
  created_by: { id: string; name: string };
  created_at: string;
};

export type PayoutInput = {
  agent_id: string;
  paid_at: string;
  method: string;
  note: string;
} & ({ kind: "sharing"; amount: number } | { kind: Exclude<CommissionKind, "sharing">; entry_ids: string[] });
