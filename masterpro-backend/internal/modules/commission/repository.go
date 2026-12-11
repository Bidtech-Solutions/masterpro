package commission

import (
	"context"
	"database/sql"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
)

const displayKind = "CASE WHEN ce.kind = 'agent' THEN ce.side::text ELSE ce.kind::text END"

type Repository struct{ db *gorm.DB }

func NewRepository(db *gorm.DB) *Repository { return &Repository{db: db} }

func (r *Repository) agentID(ctx context.Context, column string, id uuid.UUID) (uuid.UUID, error) {
	var agent models.Agent
	result := r.db.WithContext(ctx).Select("id").Where(column+" = ?", id).Take(&agent)
	return agent.ID, result.Error
}

func agentEntries(db *gorm.DB, id uuid.UUID) *gorm.DB {
	q := db.Table("commission_entries AS ce").Where("ce.beneficiary_type = 'agent'")
	if id != uuid.Nil {
		return q.Where("ce.agent_id = ?", id)
	}
	return q
}

func (r *Repository) summary(ctx context.Context, id uuid.UUID) (summary, error) {
	result := summary{ByKind: map[string]balance{"listing": {}, "closing": {}, "referral": {}, "sharing": {}}}
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var rows []struct {
			Kind         string
			Unpaid, Paid int64
		}
		if err := agentEntries(tx, id).
			Select(displayKind + ` AS kind,
				COALESCE(SUM(ce.amount) FILTER (WHERE ce.status = 'unpaid'), 0) AS unpaid,
				COALESCE(SUM(ce.amount) FILTER (WHERE ce.status = 'paid'), 0) AS paid`).
			Where("ce.kind IN ('agent', 'referral') AND ce.status IN ('unpaid', 'paid')").
			Group(displayKind).Scan(&rows).Error; err != nil {
			return err
		}
		for _, row := range rows {
			result.ByKind[row.Kind] = balance{Unpaid: row.Unpaid, Paid: row.Paid}
		}

		var ledger struct{ Accumulated, Withdrawn int64 }
		if err := tx.Model(&models.SharingProfitEntry{}).
			Select(`COALESCE(SUM(omset_delta), 0) AS accumulated,
				COALESCE(-SUM(omset_delta) FILTER (WHERE payout_id IS NOT NULL AND omset_delta < 0), 0) AS withdrawn`).
			Where("leader_id = ?", id).Scan(&ledger).Error; err != nil {
			return err
		}
		result.ByKind["sharing"] = balance{
			Unpaid: SharingBalance(ledger.Accumulated),
			Paid:   SharingBalance(ledger.Withdrawn),
		}
		return nil
	}, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
	for _, amount := range result.ByKind {
		result.Totals.Unpaid += amount.Unpaid
		result.Totals.Paid += amount.Paid
	}
	return result, err
}

func (r *Repository) entries(ctx context.Context, f entryQuery, p pagination.Params) ([]entry, pagination.Meta, error) {
	items := make([]entry, 0)
	var total int64
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		q := agentEntries(tx, f.AgentID).Joins("JOIN sales s ON s.id = ce.sale_id")
		if len(f.Kinds) > 0 {
			q = q.Where("("+displayKind+") IN ?", f.Kinds)
		}
		if len(f.Statuses) > 0 {
			q = q.Where("ce.status IN ?", f.Statuses)
		}
		if f.From != "" {
			q = q.Where("s.sold_at >= ?", f.From)
		}
		if f.To != "" {
			q = q.Where("s.sold_at <= ?", f.To)
		}
		if err := q.Count(&total).Error; err != nil {
			return err
		}
		if p.Page > pagination.NewMeta(p, total).TotalPages {
			return nil
		}
		return q.Joins("JOIN properties pr ON pr.id = s.property_id").
			Select(`ce.id, ce.sale_id, ce.side, ce.amount, ce.status, ce.payout_id, ` + displayKind + ` AS kind,
				pr.id AS property_id, pr.code AS property_code, pr.title AS property_title,
				to_char(s.sold_at, 'YYYY-MM-DD') AS sold_at`).
			Order("s.sold_at DESC, ce.id DESC").Offset(p.Offset()).Limit(p.PerPage).Scan(&items).Error
	}, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
	return items, pagination.NewMeta(p, total), err
}
