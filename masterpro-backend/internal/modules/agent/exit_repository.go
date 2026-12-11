package agent

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"github.com/bidtech-solutions/masterpro/backend/internal/audit"
	"github.com/bidtech-solutions/masterpro/backend/internal/database"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/commission"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

func (r *repository) PreviewExit(ctx context.Context, id uuid.UUID, exitedAt string) (ExitPreview, error) {
	var result ExitPreview
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		agent, err := loadExitAgent(tx, id)
		if err != nil {
			return err
		}
		snapshot, err := readExitSnapshot(tx, agent, exitedAt)
		result = snapshot.preview
		return err
	}, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
	return result, err
}

func loadExitAgent(tx *gorm.DB, id uuid.UUID) (models.Agent, error) {
	var agent models.Agent
	err := tx.Select("id", "user_id", "agent_code", "status").Preload("User", func(db *gorm.DB) *gorm.DB {
		return db.Select("id", "name")
	}).Take(&agent, "id = ?", id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return models.Agent{}, apperror.NotFound("Agen")
	}
	if err == nil && agent.Status == models.AgentExited {
		return models.Agent{}, apperror.Conflict(apperror.CodeAgentExited, "Agen sudah keluar")
	}
	return agent, err
}

type exitListing struct {
	ID   uuid.UUID
	Slug string
}

type exitSnapshot struct {
	preview  ExitPreview
	omset    int64
	listings []exitListing
}

func readExitSnapshot(tx *gorm.DB, agent models.Agent, exitedAt string) (exitSnapshot, error) {
	var hasConflictingSale bool
	if err := tx.Raw(`SELECT EXISTS (SELECT 1 FROM sales WHERE sold_at >= ?
		AND (listing_agent_id = ? OR closing_agent_id = ?))`, exitedAt, agent.ID, agent.ID).
		Scan(&hasConflictingSale).Error; err != nil {
		return exitSnapshot{}, err
	}
	if hasConflictingSale {
		return exitSnapshot{}, apperror.Conflict(apperror.CodeExitDateConflict, "Pilih tanggal keluar setelah tanggal penjualan terakhir agen")
	}

	result := exitSnapshot{preview: ExitPreview{
		Agent:    LeaderSummary{ID: agent.ID, AgentCode: agent.AgentCode, Name: agent.User.Name},
		ExitedAt: exitedAt,
		Members:  make([]ExitMember, 0),
	}}

	var funds struct{ ReferralUnpaid, Omset int64 }
	err := tx.Raw(`SELECT
		(SELECT COALESCE(SUM(amount), 0) FROM commission_entries
		 WHERE agent_id = @id AND kind = 'referral' AND status = 'unpaid') AS referral_unpaid,
		(SELECT COALESCE(SUM(omset_delta), 0) FROM sharing_profit_ledger WHERE leader_id = @id) AS omset`,
		sql.Named("id", agent.ID)).Scan(&funds).Error
	if err != nil {
		return exitSnapshot{}, err
	}
	sharing := commission.SharingBalance(funds.Omset)
	result.omset = funds.Omset
	result.preview.Forfeited = ExitFunds{ReferralUnpaid: funds.ReferralUnpaid, SharingBalance: sharing, Total: funds.ReferralUnpaid + sharing}

	if err := tx.Table("agents AS member").Joins("JOIN users ON users.id = member.user_id").
		Select("member.id AS agent_id, member.agent_code, users.name").
		Where("member.leader_id = ?", agent.ID).Order("users.name, member.id").
		Scan(&result.preview.Members).Error; err != nil {
		return exitSnapshot{}, err
	}
	result.preview.MemberCount = len(result.preview.Members)
	if err := tx.Model(&models.Property{}).Select("id", "slug").Where("listing_agent_id = ?", agent.ID).
		Order("id").Find(&result.listings).Error; err != nil {
		return exitSnapshot{}, err
	}
	result.preview.ListingsTakenOver = int64(len(result.listings))
	data, err := json.Marshal(struct {
		Preview  ExitPreview
		Omset    int64
		Listings []exitListing
	}{result.preview, result.omset, result.listings})
	if err != nil {
		return exitSnapshot{}, err
	}
	digest := sha256.Sum256(data)
	result.preview.PreviewKey = hex.EncodeToString(digest[:])
	return result, nil
}

func (r *repository) Exit(ctx context.Context, id, actorID uuid.UUID, input exitInput) (*models.Agent, []string, error) {
	exitedAt, err := time.ParseInLocation(time.DateOnly, input.date, exitWIB)
	if err != nil {
		return nil, nil, err
	}
	var updated models.Agent
	var slugs []string
	err = r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := database.LockAgentNetwork(tx, true); err != nil {
			return err
		}
		// Payout mengambil kunci agen yang sama sebelum mengubah komisi atau saldo sharing.
		agent, err := loadExitAgent(tx.Clauses(clause.Locking{Strength: "UPDATE"}), id)
		if err != nil {
			return err
		}
		snapshot, err := readExitSnapshot(tx, agent, input.date)
		if err != nil {
			return err
		}
		if snapshot.preview.PreviewKey != input.previewKey {
			return exitPreviewChanged()
		}
		now := time.Now().UTC()
		if err := finalizeAgentExit(tx, agent, actorID, exitedAt.UTC(), now, snapshot); err != nil {
			return err
		}
		if err := r.audit.RecordRequired(ctx, tx, audit.Entry{
			ActorID: &actorID, EntityType: "agent", EntityID: &id, Action: "agent.exited",
			Changes: map[string]any{"reason": input.reason, "exited_at": input.date,
				"forfeited": snapshot.preview.Forfeited, "member_count": snapshot.preview.MemberCount,
				"listings_taken_over": snapshot.preview.ListingsTakenOver},
		}); err != nil {
			return err
		}
		for _, item := range snapshot.listings {
			slugs = append(slugs, item.Slug)
		}
		return withNetworkDetails(tx).Take(&updated, "id = ?", id).Error
	})
	if err != nil {
		return nil, nil, err
	}
	return &updated, slugs, nil
}

func finalizeAgentExit(tx *gorm.DB, agent models.Agent, actorID uuid.UUID, exitedAt, now time.Time, snapshot exitSnapshot) error {
	if err := tx.Model(&models.Agent{}).Where("id = ?", agent.ID).
		Updates(map[string]any{"status": models.AgentExited, "exited_at": exitedAt, "updated_at": now}).Error; err != nil {
		return err
	}
	if err := tx.Model(&models.User{}).Where("id = ?", agent.UserID).
		Updates(map[string]any{"status": models.UserInactive, "updated_at": now}).Error; err != nil {
		return err
	}
	if err := tx.Model(&models.RefreshToken{}).Where("user_id = ? AND revoked_at IS NULL", agent.UserID).
		UpdateColumn("revoked_at", now).Error; err != nil {
		return err
	}
	if err := tx.Model(&models.CommissionEntry{}).Where("agent_id = ? AND status = 'unpaid' AND kind IN ('referral', 'sharing')", agent.ID).
		UpdateColumn("status", "forfeited").Error; err != nil {
		return err
	}
	if snapshot.omset != 0 {
		if err := tx.Create(&models.SharingProfitEntry{ID: uuid.New(), LeaderID: agent.ID, OmsetDelta: -snapshot.omset, CreatedAt: now}).Error; err != nil {
			return err
		}
	}
	if err := tx.Exec(`INSERT INTO leader_change_logs (agent_id, from_leader_id, changed_by, changed_at, reason, join_method)
		SELECT id, leader_id, ?, ?, 'Leader keluar', 'generasi_pertama' FROM agents WHERE leader_id = ?`,
		actorID, now, agent.ID).Error; err != nil {
		return err
	}
	if err := tx.Model(&models.Agent{}).Where("leader_id = ?", agent.ID).
		Updates(map[string]any{"leader_id": nil, "join_method": models.JoinGenerasiPertama, "updated_at": now}).Error; err != nil {
		return err
	}
	takeover := tx.Model(&models.Property{}).Where("listing_agent_id = ?", agent.ID).
		Updates(map[string]any{"original_listing_agent_id": agent.ID, "listing_agent_id": nil, "taken_over_at": now,
			"updated_by": actorID, "updated_at": now})
	if takeover.Error != nil {
		return takeover.Error
	}
	if takeover.RowsAffected != snapshot.preview.ListingsTakenOver {
		return exitPreviewChanged()
	}
	return nil
}

func exitPreviewChanged() error {
	return apperror.Conflict(apperror.CodeExitPreviewChanged, "Dampak pengeluaran agen berubah. Tinjau ulang sebelum mengonfirmasi")
}
