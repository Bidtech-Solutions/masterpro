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
