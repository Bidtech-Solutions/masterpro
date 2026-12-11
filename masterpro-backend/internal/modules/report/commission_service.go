package report

import (
	"context"
	"time"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/modules/commission"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

var reportWIB = time.FixedZone("WIB", 7*3600)

// CommissionReport menyusun laporan komisi perusahaan (B8, API.md §18).
func (s *service) CommissionReport(ctx context.Context, q CommissionReportQuery) (*CommissionReport, error) {
	today := s.now().In(reportWIB)
	period, err := resolvePeriod(q.From, q.To, today)
	if err != nil {
		return nil, err
	}

	filter := CommissionFilter{From: period.From, To: period.To}
	if q.AgentID != "" {
		id, err := uuid.Parse(q.AgentID)
		if err != nil || id == uuid.Nil {
			return nil, invalidReportFilter("agent_id", "Pilih agen yang valid")
		}
		exists, err := s.repo.AgentExists(ctx, id)
		if err != nil {
			return nil, apperror.Internal(err)
		}
		if !exists {
			return nil, apperror.NotFound("Agen")
		}
		filter.AgentID = &id
	}

	totals, err := s.repo.CommissionTotals(ctx, filter)
	if err != nil {
		return nil, apperror.Internal(err)
	}
	return buildCommissionReport(period, today.Format(time.DateOnly), totals), nil
}

func buildCommissionReport(period ReportPeriod, today string, t CommissionTotals) *CommissionReport {
	var held, forfeitedSharing int64
	for _, omset := range t.LeaderOmsets {
		held += commission.SharingBalance(omset)
	}
	for _, omset := range t.ForfeitedOmsets {
		forfeitedSharing += commission.SharingBalance(omset)
	}
	return &CommissionReport{
		Period:             period,
		SalesCount:         t.SalesCount,
		GrossCommission:    t.GrossCommission,
		CompanyNetRevenue:  t.CompanyNetRevenue,
		CompanySideRevenue: t.CompanySideRevenue,
		CompanyRevenue:     t.CompanyNetRevenue + t.CompanySideRevenue,
		PaidOut:            PaidOut{Agent: t.PaidAgent, Referral: t.PaidReferral, Sharing: t.PaidSharing},
		AsOf: ReportPosition{
			Date: today,
			CommissionPayable: CommissionPayable{
				Agent: t.PayableAgent, Referral: t.PayableReferral, Total: t.PayableAgent + t.PayableReferral,
			},
			SharingBalanceHeld: held,
			ForfeitedToCompany: t.ForfeitedReferral + forfeitedSharing,
		},
	}
}

// resolvePeriod memvalidasi from/to dan mengisi yang kosong dengan batas bulan berjalan (WIB).
func resolvePeriod(from, to string, today time.Time) (ReportPeriod, error) {
	first := time.Date(today.Year(), today.Month(), 1, 0, 0, 0, 0, time.UTC)
	period := ReportPeriod{
		From: first.Format(time.DateOnly),
		To:   first.AddDate(0, 1, -1).Format(time.DateOnly),
	}
	for _, field := range []struct {
		name, value string
		target      *string
	}{{"from", from, &period.From}, {"to", to, &period.To}} {
		if field.value == "" {
			continue
		}
		day, err := time.Parse(time.DateOnly, field.value)
		if err != nil || day.Year() < 1 || day.Format(time.DateOnly) != field.value {
			return ReportPeriod{}, invalidReportFilter(field.name, "Gunakan format tanggal YYYY-MM-DD")
		}
		*field.target = field.value
	}
	if period.From > period.To {
		return ReportPeriod{}, invalidReportFilter("to", "Tanggal akhir harus sama atau setelah tanggal awal")
	}
	return period, nil
}

func invalidReportFilter(field, message string) error {
	return apperror.Validation(apperror.FieldError{Field: field, Code: "invalid", Message: message})
}
