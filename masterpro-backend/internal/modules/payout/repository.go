package payout

import (
	"bytes"
	"context"
	"database/sql"
	"errors"
	"fmt"
	"math"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"github.com/bidtech-solutions/masterpro/backend/internal/audit"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/commission"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
)

type Repository struct {
	db    *gorm.DB
	audit *audit.Logger
}

func NewRepository(db *gorm.DB) *Repository {
	return &Repository{db: db, audit: audit.New(db)}
}

func (r *Repository) Create(ctx context.Context, input createInput, payment models.Payout) (Result, error) {
	var result Result
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if len(payment.RequestHash) > 0 {
			already, err := replay(tx, payment)
			if err != nil {
				return err
			}
			if already {
				result, err = readResult(tx, listFilter{}, payment.ID)
				return err
			}
		}

		var agent models.Agent
		err := tx.Select("id", "status", "exited_at").Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("id = ?", input.AgentID).Take(&agent).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return apperror.NotFound("Agen")
		}
		if err != nil {
			return err
		}
		if agent.Status == models.AgentExited && (input.Kind == "referral" || input.Kind == "sharing") {
			return apperror.Conflict("AGENT_EXITED", "Referral dan sharing profit agen keluar tidak dapat dibayar")
		}

		var omsetDelta int64
		if input.Kind == "sharing" {
			omsetDelta, err = sharingDelta(tx, input.AgentID, input.Amount)
			payment.Amount = input.Amount
		} else {
			payment.Amount, err = payableTotal(tx, input, agent)
		}
		if err != nil {
			return err
		}

		payment.InvoiceNo, err = nextInvoice(tx, payment.CreatedAt, payment.Kind)
		if err != nil {
			return err
		}
		if err := tx.Create(&payment).Error; err != nil {
			return err
		}
		if input.Kind == "sharing" {
			err = tx.Create(&models.SharingProfitEntry{
				ID: uuid.New(), LeaderID: payment.AgentID, PayoutID: &payment.ID, OmsetDelta: omsetDelta,
			}).Error
		} else {
			err = tx.Model(&models.CommissionEntry{}).Where("id IN ?", input.EntryIDs).
				Updates(map[string]any{"status": "paid", "payout_id": payment.ID}).Error
		}
		if err != nil {
			return err
		}
		if err := r.audit.RecordRequired(ctx, tx, audit.Entry{
			ActorID: &payment.CreatedBy, EntityType: "payout", EntityID: &payment.ID, Action: "payout.recorded",
			Changes: map[string]any{"agent_id": payment.AgentID, "kind": payment.Kind, "amount": payment.Amount, "invoice_no": payment.InvoiceNo},
		}); err != nil {
			return err
		}
		result, err = readResult(tx, listFilter{}, payment.ID)
		return err
	})
	return result, err
}

func replay(tx *gorm.DB, payment models.Payout) (bool, error) {
	if err := tx.Exec("SELECT pg_advisory_xact_lock(hashtext('masterpro.payout'), hashtext(?))", payment.ID.String()).Error; err != nil {
		return false, err
	}
	var prior models.Payout
	err := tx.Select("created_by", "request_hash").Where("id = ?", payment.ID).Take(&prior).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	if prior.CreatedBy != payment.CreatedBy || !bytes.Equal(prior.RequestHash, payment.RequestHash) {
		return false, apperror.Conflict("IDEMPOTENCY_KEY_REUSED", "Kunci pencatatan sudah digunakan untuk permintaan lain")
	}
	return true, nil
}

func sharingDelta(tx *gorm.DB, agentID uuid.UUID, requested int64) (int64, error) {
	var accumulated int64
	if err := tx.Model(&models.SharingProfitEntry{}).Where("leader_id = ?", agentID).
		Select("COALESCE(SUM(omset_delta), 0)").Scan(&accumulated).Error; err != nil {
		return 0, err
	}
	withdrawal, err := commission.CalculateSharingWithdrawal(accumulated, requested)
	switch {
	case errors.Is(err, commission.ErrSharingThresholdNotMet):
		return 0, apperror.New(http.StatusUnprocessableEntity, "SHARING_THRESHOLD_NOT_MET", "Akumulasi omset belum mencapai ambang penarikan")
	case errors.Is(err, commission.ErrPayoutExceedsBalance):
		return 0, apperror.New(http.StatusUnprocessableEntity, "PAYOUT_EXCEEDS_BALANCE", "Nominal pembayaran melebihi saldo sharing profit")
	default:
		return withdrawal.OmsetDelta, err
	}
}

func payableTotal(tx *gorm.DB, input createInput, agent models.Agent) (int64, error) {
	query := tx.Table("commission_entries AS ce").Select("ce.id, ce.amount").
		Where("ce.id IN ? AND ce.agent_id = ? AND ce.beneficiary_type = 'agent' AND ce.status = 'unpaid' AND ce.payout_id IS NULL",
			input.EntryIDs, input.AgentID)
	if input.Kind == "referral" {
		query = query.Where("ce.kind = 'referral'")
	} else {
		query = query.Where("ce.kind = 'agent' AND ce.side = ?", input.Kind)
	}
	if agent.Status == models.AgentExited {
		if agent.ExitedAt == nil {
			return 0, apperror.Conflict("ENTRY_NOT_PAYABLE", "Tanggal keluar agen belum tercatat")
		}
		query = query.Joins("JOIN sales s ON s.id = ce.sale_id").
			Where("s.sold_at < ?", agent.ExitedAt.In(wib).Format(time.DateOnly))
	}
	var entries []models.CommissionEntry
	if err := query.Clauses(clause.Locking{Strength: "UPDATE", Table: clause.Table{Name: "ce"}}).
		Order("ce.id").Find(&entries).Error; err != nil {
		return 0, err
	}
	if len(entries) != len(input.EntryIDs) {
		return 0, apperror.Conflict("ENTRY_NOT_PAYABLE", "Ada entri yang sudah dibayar atau tidak sesuai dengan agen dan jenis komisi")
	}
	var total int64
	for _, item := range entries {
		if item.Amount > math.MaxInt64-total {
			return 0, invalid("entry_ids", "Total pembayaran melebihi batas rupiah")
		}
		total += item.Amount
	}
	return total, nil
}

func nextInvoice(tx *gorm.DB, now time.Time, kind string) (string, error) {
	date := now.In(wib).Format("20060102")
	var numbers [2]int
	for i, scope := range []string{"overall", date} {
		if err := tx.Raw(`
			INSERT INTO invoice_counters (scope, last_value) VALUES (?, 1)
			ON CONFLICT (scope) DO UPDATE SET last_value = invoice_counters.last_value + 1
			RETURNING last_value
		`, scope).Scan(&numbers[i]).Error; err != nil {
			return "", err
		}
	}
	return fmt.Sprintf("%s/%03d/%04d/%s/MASTERPRO", date, numbers[1], numbers[0], strings.ToUpper(kind)), nil
}

const payoutColumns = `p.id, p.agent_id, a.agent_code AS agent_agent_code, u.name AS agent_name,
	p.kind, p.amount, to_char(p.paid_at, 'YYYY-MM-DD') AS paid_at, p.method, p.note,
	p.invoice_no, p.created_by AS creator_id, creator.name AS creator_name, p.created_at`

func payoutQuery(db *gorm.DB, filter listFilter) *gorm.DB {
	query := db.Table("payouts AS p").Joins("JOIN agents a ON a.id = p.agent_id").
		Joins("JOIN users u ON u.id = a.user_id").Joins("JOIN users creator ON creator.id = p.created_by")
	if filter.UserID != nil {
		query = query.Where("a.user_id = ?", filter.UserID)
	}
	if filter.AgentID != nil {
		query = query.Where("p.agent_id = ?", filter.AgentID)
	}
	if filter.Kind != "" {
		query = query.Where("p.kind = ?", filter.Kind)
	}
	if filter.From != "" {
		query = query.Where("p.paid_at >= ?", filter.From)
	}
	if filter.To != "" {
		query = query.Where("p.paid_at <= ?", filter.To)
	}
	return query
}

func readResult(db *gorm.DB, filter listFilter, id uuid.UUID) (Result, error) {
	var result Result
	row := payoutQuery(db, filter).Select(payoutColumns).Where("p.id = ?", id).Scan(&result)
	if row.Error != nil {
		return Result{}, row.Error
	}
	if row.RowsAffected == 0 {
		return Result{}, apperror.NotFound("Pembayaran")
	}
	result.CreatedAt = result.CreatedAt.UTC()
	return result, nil
}

func (r *Repository) List(ctx context.Context, filter listFilter, page pagination.Params) ([]Result, pagination.Meta, error) {
	results := make([]Result, 0)
	var total int64
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		query := payoutQuery(tx, filter)
		if err := query.Count(&total).Error; err != nil {
			return err
		}
		if page.Page > pagination.NewMeta(page, total).TotalPages {
			return nil
		}
		return query.Select(payoutColumns).Order("p.paid_at DESC, p.created_at DESC, p.id DESC").
			Offset(page.Offset()).Limit(page.PerPage).Scan(&results).Error
	}, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
	for i := range results {
		results[i].CreatedAt = results[i].CreatedAt.UTC()
	}
	return results, pagination.NewMeta(page, total), err
}

func (r *Repository) Detail(ctx context.Context, filter listFilter, id uuid.UUID) (Detail, error) {
	db := r.db.WithContext(ctx)
	result, err := readResult(db, filter, id)
	if err != nil {
		return Detail{}, err
	}
	detail := Detail{Result: result, Items: make([]Item, 0)}
	if result.Kind == "sharing" {
		err := db.Model(&models.SharingProfitEntry{}).Where("payout_id = ?", id).
			Select("COALESCE(-SUM(omset_delta), 0)").Scan(&detail.OmsetReduction).Error
		return detail, err
	}
	err = db.Raw(`
		SELECT ce.id, ce.sale_id, ce.side, ce.amount, ce.status, ce.payout_id,
			CASE WHEN ce.kind = 'agent' THEN ce.side::text ELSE ce.kind::text END AS kind,
			pr.id AS property_id, pr.code AS property_code, pr.title AS property_title,
			to_char(s.sold_at, 'YYYY-MM-DD') AS sold_at
		FROM commission_entries ce JOIN sales s ON s.id = ce.sale_id JOIN properties pr ON pr.id = s.property_id
		WHERE ce.payout_id = ? ORDER BY s.sold_at DESC, ce.id DESC
	`, id).Scan(&detail.Items).Error
	return detail, err
}
