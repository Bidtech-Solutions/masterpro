package report

import (
	"context"
	"database/sql"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Kondisi agen opsional: NULL berarti semua agen.
const anyAgent = "CAST(@agent AS uuid) IS NULL"

func (r *gormRepository) AgentExists(ctx context.Context, id uuid.UUID) (bool, error) {
	var exists bool
	err := r.db.WithContext(ctx).Raw("SELECT EXISTS (SELECT 1 FROM agents WHERE id = ?)", id).Scan(&exists).Error
	return exists, err
}

func (r *gormRepository) CommissionTotals(ctx context.Context, f CommissionFilter) (CommissionTotals, error) {
	var totals CommissionTotals
	var agent any
	if f.AgentID != nil {
		agent = *f.AgentID
	}
	args := []any{sql.Named("from", f.From), sql.Named("to", f.To), sql.Named("agent", agent)}
	var period struct{ SalesCount, GrossCommission, CompanyNetRevenue, CompanySideRevenue int64 }
	var paid struct{ PaidAgent, PaidReferral, PaidSharing int64 }
	var entries struct{ PayableAgent, PayableReferral, ForfeitedReferral int64 }
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Setiap penjualan dipecah menjadi dua sisi; filter agen memilih sisi yang ia kerjakan.
		if err := tx.Raw(`WITH sides AS (
				SELECT s.id AS sale_id, v.side
				FROM sales s
				CROSS JOIN LATERAL (VALUES
					('listing'::commission_side, s.listing_agent_id),
					('closing'::commission_side, s.closing_agent_id)) AS v(side, agent_id)
				WHERE s.sold_at BETWEEN @from AND @to AND (`+anyAgent+` OR v.agent_id = @agent)
			)
			SELECT
				(SELECT COUNT(DISTINCT sale_id) FROM sides) AS sales_count,
				COALESCE(SUM(ce.amount), 0) AS gross_commission,
				COALESCE(SUM(ce.amount) FILTER (WHERE ce.kind = 'company_net'), 0) AS company_net_revenue,
				COALESCE(SUM(ce.amount) FILTER (WHERE ce.kind = 'company_side'), 0) AS company_side_revenue
			FROM sides JOIN commission_entries ce ON ce.sale_id = sides.sale_id AND ce.side = sides.side`,
			args...).Scan(&period).Error; err != nil {
			return err
		}

		if err := tx.Raw(`SELECT
				COALESCE(SUM(amount) FILTER (WHERE kind IN ('listing', 'closing')), 0) AS paid_agent,
				COALESCE(SUM(amount) FILTER (WHERE kind = 'referral'), 0) AS paid_referral,
				COALESCE(SUM(amount) FILTER (WHERE kind = 'sharing'), 0) AS paid_sharing
			FROM payouts
			WHERE paid_at BETWEEN @from AND @to AND (`+anyAgent+` OR agent_id = @agent)`,
			args...).Scan(&paid).Error; err != nil {
			return err
		}

		if err := tx.Raw(`SELECT
				COALESCE(SUM(amount) FILTER (WHERE status = 'unpaid' AND kind = 'agent'), 0) AS payable_agent,
				COALESCE(SUM(amount) FILTER (WHERE status = 'unpaid' AND kind = 'referral'), 0) AS payable_referral,
				COALESCE(SUM(amount) FILTER (WHERE status = 'forfeited' AND kind = 'referral'), 0) AS forfeited_referral
			FROM commission_entries
			WHERE beneficiary_type = 'agent' AND (`+anyAgent+` OR agent_id = @agent)`,
			args...).Scan(&entries).Error; err != nil {
			return err
		}

		if err := tx.Raw(`SELECT SUM(omset_delta) FROM sharing_profit_ledger
			WHERE `+anyAgent+` OR leader_id = @agent
			GROUP BY leader_id HAVING SUM(omset_delta) > 0`,
			args...).Scan(&totals.LeaderOmsets).Error; err != nil {
			return err
		}

		// Baris negatif tanpa penjualan dan payout hanya dibuat saat agen keluar (B7).
		return tx.Raw(`SELECT -omset_delta FROM sharing_profit_ledger
			WHERE sale_id IS NULL AND payout_id IS NULL AND omset_delta < 0
				AND (`+anyAgent+` OR leader_id = @agent)`,
			args...).Scan(&totals.ForfeitedOmsets).Error
	}, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
	if err != nil {
		return CommissionTotals{}, err
	}
	totals.SalesCount, totals.GrossCommission = period.SalesCount, period.GrossCommission
	totals.CompanyNetRevenue, totals.CompanySideRevenue = period.CompanyNetRevenue, period.CompanySideRevenue
	totals.PaidAgent, totals.PaidReferral, totals.PaidSharing = paid.PaidAgent, paid.PaidReferral, paid.PaidSharing
	totals.PayableAgent, totals.PayableReferral = entries.PayableAgent, entries.PayableReferral
	totals.ForfeitedReferral = entries.ForfeitedReferral
	return totals, nil
}
