/** Respons GET /reports/commissions (API.md §18). Semua nominal integer rupiah. */
export type CommissionReport = {
  period: { from: string; to: string };
  sales_count: number;
  gross_commission: number;
  company_net_revenue: number;
  company_side_revenue: number;
  company_revenue: number;
  paid_out: { agent: number; referral: number; sharing: number };
  as_of: {
    date: string;
    commission_payable: { agent: number; referral: number; total: number };
    sharing_balance_held: number;
    forfeited_to_company: number;
  };
};
