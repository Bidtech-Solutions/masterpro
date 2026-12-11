/** Respons GET /public/commission/simulate (API.md §7.10). Semua nominal integer rupiah. */
export type SimulatorWorkedBy = "agent" | "company";

export type SimulatorSide = {
  side: "listing" | "closing";
  amount: number;
  worked_by: SimulatorWorkedBy;
  agent: number;
  company_net: number;
  company_side: number;
  referral: number;
  sharing: number;
};

export type CommissionSimulation = {
  price: number;
  gross_commission: number;
  rates: {
    gross_percent: number;
    listing_side_percent: number;
    closing_side_percent: number;
    agent_percent: number;
    company_percent: number;
    referral_percent: number;
    sharing_percent: number;
  };
  sides: SimulatorSide[];
  totals: { agent: number; company: number; referral: number; sharing: number };
};

export type SimulatorQuery = {
  price: number;
  listing_by: SimulatorWorkedBy;
  closing_by: SimulatorWorkedBy;
  listing_has_leader: boolean;
  closing_has_leader: boolean;
};
