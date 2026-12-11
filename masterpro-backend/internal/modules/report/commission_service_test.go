package report_test

import (
	"context"
	"errors"
	"net/http"
	"testing"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/modules/report"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

func TestCommissionReportCombinesTotals(t *testing.T) {
	mock := &mockRepo{agent: true, totals: report.CommissionTotals{
		SalesCount: 3, GrossCommission: 133_500_000, CompanyNetRevenue: 18_535_500, CompanySideRevenue: 4_500_000,
		PaidAgent: 1_800_000, PaidSharing: 100_000, PayableAgent: 99_600_000, PayableReferral: 250,
		ForfeitedReferral: 6_262_500,
		// Saldo sharing dihitung per leader lalu dijumlahkan: 1.001 + 0 (sisa 99 omset dibulatkan ke bawah).
		LeaderOmsets:    []int64{100_100, 99},
		ForfeitedOmsets: []int64{90_100_000},
	}}
	id := uuid.New()
	got, err := report.NewService(mock, "").CommissionReport(context.Background(), report.CommissionReportQuery{
		From: "2026-01-01", To: "2026-01-31", AgentID: id.String(),
	})
	if err != nil {
		t.Fatal(err)
	}
	if mock.filter == nil || mock.filter.From != "2026-01-01" || mock.filter.To != "2026-01-31" ||
		mock.filter.AgentID == nil || *mock.filter.AgentID != id {
		t.Fatalf("filter tidak diteruskan: %+v", mock.filter)
	}
	if got.Period != (report.ReportPeriod{From: "2026-01-01", To: "2026-01-31"}) || got.CompanyRevenue != 23_035_500 {
		t.Fatalf("ringkasan periode salah: %+v", got)
	}
	if got.PaidOut != (report.PaidOut{Agent: 1_800_000, Sharing: 100_000}) {
		t.Fatalf("paid_out salah: %+v", got.PaidOut)
	}
	position := got.AsOf
	if position.CommissionPayable != (report.CommissionPayable{Agent: 99_600_000, Referral: 250, Total: 99_600_250}) ||
		position.SharingBalanceHeld != 1_001 || position.ForfeitedToCompany != 7_163_500 || len(position.Date) != 10 {
		t.Fatalf("posisi saat ini salah: %+v", position)
	}
}

func TestCommissionReportDefaultsToCurrentMonth(t *testing.T) {
	mock := &mockRepo{}
	got, err := report.NewService(mock, "").CommissionReport(context.Background(), report.CommissionReportQuery{})
	if err != nil {
		t.Fatal(err)
	}
	if mock.filter.AgentID != nil || got.Period.From[8:] != "01" || got.Period.From[:7] != got.Period.To[:7] ||
		got.Period.From[:7] != got.AsOf.Date[:7] {
		t.Fatalf("periode bawaan harus bulan berjalan: %+v, as_of %s", got.Period, got.AsOf.Date)
	}
}

func TestCommissionReportRejectsInvalidFilters(t *testing.T) {
	cases := []struct {
		name   string
		query  report.CommissionReportQuery
		status int
		field  string
	}{
		{"format from", report.CommissionReportQuery{From: "2026-1-01"}, http.StatusUnprocessableEntity, "from"},
		{"tanggal tidak ada", report.CommissionReportQuery{To: "2026-02-30"}, http.StatusUnprocessableEntity, "to"},
		{"rentang terbalik", report.CommissionReportQuery{From: "2026-02-01", To: "2026-01-31"}, http.StatusUnprocessableEntity, "to"},
		{"agen bukan uuid", report.CommissionReportQuery{AgentID: "company"}, http.StatusUnprocessableEntity, "agent_id"},
		{"agen tidak ada", report.CommissionReportQuery{AgentID: uuid.NewString()}, http.StatusNotFound, ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			mock := &mockRepo{}
			_, err := report.NewService(mock, "").CommissionReport(context.Background(), tc.query)
			var appErr *apperror.Error
			if !errors.As(err, &appErr) || appErr.Status != tc.status {
				t.Fatalf("error = %v, ingin status %d", err, tc.status)
			}
			if tc.field != "" && (len(appErr.Details) != 1 || appErr.Details[0].Field != tc.field) {
				t.Fatalf("detail = %+v, ingin field %s", appErr.Details, tc.field)
			}
			if mock.filter != nil {
				t.Fatal("repository tidak boleh dipanggil untuk filter tidak valid")
			}
		})
	}
}
