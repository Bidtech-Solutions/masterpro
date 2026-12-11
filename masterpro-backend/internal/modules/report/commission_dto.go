package report

import "github.com/google/uuid"

// CommissionReportQuery query GET /reports/commissions (API.md §18).
type CommissionReportQuery struct {
	From    string
	To      string
	AgentID string
}

// CommissionFilter adalah query yang sudah divalidasi untuk repository.
type CommissionFilter struct {
	From    string
	To      string
	AgentID *uuid.UUID
}

// CommissionTotals berisi angka mentah dari database. Saldo sharing dihitung di service
// memakai rumus modul commission agar tidak ada duplikasi persentase di SQL.
type CommissionTotals struct {
	SalesCount         int64
	GrossCommission    int64
	CompanyNetRevenue  int64
	CompanySideRevenue int64
	PaidAgent          int64
	PaidReferral       int64
	PaidSharing        int64
	PayableAgent       int64
	PayableReferral    int64
	ForfeitedReferral  int64
	LeaderOmsets       []int64
	ForfeitedOmsets    []int64
}

// ReportPeriod rentang tanggal laporan (inklusif, WIB).
type ReportPeriod struct {
	From string `json:"from"`
	To   string `json:"to"`
}

// PaidOut total payout per kelompok jenis komisi dalam periode.
type PaidOut struct {
	Agent    int64 `json:"agent"`
	Referral int64 `json:"referral"`
	Sharing  int64 `json:"sharing"`
}

// CommissionPayable komisi agen yang belum dibayar.
type CommissionPayable struct {
	Agent    int64 `json:"agent"`
	Referral int64 `json:"referral"`
	Total    int64 `json:"total"`
}

// ReportPosition posisi kewajiban saat ini (tidak mengikuti periode).
type ReportPosition struct {
	Date               string            `json:"date"`
	CommissionPayable  CommissionPayable `json:"commission_payable"`
	SharingBalanceHeld int64             `json:"sharing_balance_held"`
	ForfeitedToCompany int64             `json:"forfeited_to_company"`
}

// CommissionReport respons laporan komisi perusahaan (B8).
type CommissionReport struct {
	Period             ReportPeriod   `json:"period"`
	SalesCount         int64          `json:"sales_count"`
	GrossCommission    int64          `json:"gross_commission"`
	CompanyNetRevenue  int64          `json:"company_net_revenue"`
	CompanySideRevenue int64          `json:"company_side_revenue"`
	CompanyRevenue     int64          `json:"company_revenue"`
	PaidOut            PaidOut        `json:"paid_out"`
	AsOf               ReportPosition `json:"as_of"`
}
