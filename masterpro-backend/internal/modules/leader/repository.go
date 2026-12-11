package leader

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"github.com/bidtech-solutions/masterpro/backend/internal/audit"
	"github.com/bidtech-solutions/masterpro/backend/internal/database"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/agent"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

type Repository interface {
	Correct(ctx context.Context, correction Correction) error
	History(ctx context.Context, agentID uuid.UUID) ([]HistoryEntry, error)
	Network(ctx context.Context, ownerID uuid.UUID, byUser bool) ([]NetworkMember, int64, error)
}

type repository struct {
	db    *gorm.DB
	audit *audit.Logger
}

func NewRepository(db *gorm.DB) Repository {
	return &repository{db: db, audit: audit.New(db)}
}

func (r *repository) Correct(ctx context.Context, correction Correction) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Dua perubahan cabang yang berbeda bisa membentuk satu siklus bila berjalan bersamaan.
		if err := database.LockAgentNetwork(tx, true); err != nil {
			return fmt.Errorf("lock leader network: %w", err)
		}

		ids := []uuid.UUID{correction.AgentID}
		if correction.LeaderID != nil {
			ids = append(ids, *correction.LeaderID)
		}
		var placements []models.Agent
		// Konfirmasi penjualan (B1) harus mengambil kunci baris agen dengan urutan yang sama.
		if err := tx.Select("id", "leader_id", "join_method", "status").
			Clauses(clause.Locking{Strength: "UPDATE"}).Where("id IN ?", ids).Order("id").Find(&placements).Error; err != nil {
			return fmt.Errorf("read agent placement: %w", err)
		}

		var current, candidate *models.Agent
		for i := range placements {
			placement := &placements[i]
			if placement.ID == correction.AgentID {
				current = placement
			} else {
				candidate = placement
			}
		}
		if current == nil {
			return apperror.NotFound("Agen")
		}
		if current.Status == models.AgentExited {
			return apperror.Conflict(apperror.CodeAgentExited, "Agen sudah keluar")
		}

		sameLeader := current.LeaderID == nil && correction.LeaderID == nil ||
			current.LeaderID != nil && correction.LeaderID != nil && *current.LeaderID == *correction.LeaderID
		if sameLeader && current.JoinMethod == correction.JoinMethod {
			return nil
		}

		hasSale, err := hasConfirmedSale(tx, correction.AgentID)
		if err != nil {
			return fmt.Errorf("check confirmed sales: %w", err)
		}
		if hasSale {
			return apperror.Conflict(apperror.CodeLeaderChangeNotAllowed, "Leader tidak bisa dikoreksi karena agen sudah tercatat dalam penjualan")
		}

		if correction.LeaderID != nil {
			if candidate == nil || candidate.Status != models.AgentActive {
				return apperror.New(http.StatusUnprocessableEntity, apperror.CodeLeaderInvalid, "Leader harus merupakan agen aktif")
			}
			var createsCycle bool
			err := tx.Raw(`
				WITH RECURSIVE ancestors(id, leader_id) AS (
					SELECT id, leader_id FROM agents WHERE id = ?
					UNION
					SELECT a.id, a.leader_id FROM agents a JOIN ancestors p ON a.id = p.leader_id
				)
				SELECT EXISTS (SELECT 1 FROM ancestors WHERE id = ?)
			`, candidate.ID, current.ID).Scan(&createsCycle).Error
			if err != nil {
				return fmt.Errorf("check leader ancestry: %w", err)
			}
			if createsCycle {
				return apperror.New(http.StatusUnprocessableEntity, apperror.CodeLeaderInvalid, "Pilihan leader membuat siklus dalam jaringan agen")
			}
		}

		if err := tx.Model(&models.Agent{}).Where("id = ?", current.ID).Updates(map[string]any{
			"leader_id": correction.LeaderID, "join_method": correction.JoinMethod,
		}).Error; err != nil {
			return fmt.Errorf("update leader placement: %w", err)
		}

		if err := tx.Exec(`INSERT INTO leader_change_logs (agent_id, from_leader_id, to_leader_id, changed_by, reason, join_method)
			VALUES (?, ?, ?, ?, ?, ?)`, current.ID, current.LeaderID, correction.LeaderID, correction.ActorID,
			correction.Reason, correction.JoinMethod).Error; err != nil {
			return fmt.Errorf("record leader correction: %w", err)
		}
		return r.audit.RecordRequired(ctx, tx, audit.Entry{
			ActorID:    &correction.ActorID,
			Action:     "leader.corrected",
			EntityType: "leader",
			EntityID:   &current.ID,
			Changes: map[string]any{
				"leader_id":   map[string]any{"from": current.LeaderID, "to": correction.LeaderID},
				"join_method": map[string]any{"from": current.JoinMethod, "to": correction.JoinMethod},
			},
		})
	})
}

func hasConfirmedSale(tx *gorm.DB, agentID uuid.UUID) (bool, error) {
	var exists bool
	// Status listing lama tidak merepresentasikan penjualan tercatat.
	err := tx.Raw("SELECT EXISTS (SELECT 1 FROM sales WHERE listing_agent_id = ? OR closing_agent_id = ?)", agentID, agentID).
		Scan(&exists).Error
	return exists, err
}

func (r *repository) History(ctx context.Context, agentID uuid.UUID) ([]HistoryEntry, error) {
	db := r.db.WithContext(ctx)
	var exists bool
	if err := db.Raw("SELECT EXISTS (SELECT 1 FROM agents WHERE id = ?)", agentID).Scan(&exists).Error; err != nil {
		return nil, err
	}
	if !exists {
		return nil, apperror.NotFound("Agen")
	}

	var rows []struct {
		ID         string
		FromID     *uuid.UUID
		FromCode   string
		FromName   string
		ToID       *uuid.UUID
		ToCode     string
		ToName     string
		ActorID    *uuid.UUID
		ActorName  string
		JoinMethod models.JoinMethod
		ChangedAt  time.Time
		Reason     *string
	}
	if err := db.Raw(`
		SELECT l.id::text AS id, l.from_leader_id AS from_id, former.agent_code AS from_code, former_user.name AS from_name,
			l.to_leader_id AS to_id, assigned.agent_code AS to_code, assigned_user.name AS to_name,
			l.changed_by AS actor_id, actor.name AS actor_name, l.join_method, l.changed_at, l.reason
		FROM leader_change_logs l
		LEFT JOIN agents former ON former.id = l.from_leader_id
		LEFT JOIN users former_user ON former_user.id = former.user_id
		LEFT JOIN agents assigned ON assigned.id = l.to_leader_id
		LEFT JOIN users assigned_user ON assigned_user.id = assigned.user_id
		LEFT JOIN users actor ON actor.id = l.changed_by
		WHERE l.agent_id = ?
		ORDER BY l.changed_at DESC, l.id DESC
	`, agentID).Scan(&rows).Error; err != nil {
		return nil, fmt.Errorf("read leader history: %w", err)
	}

	entries := make([]HistoryEntry, 0, len(rows))
	for _, row := range rows {
		entry := HistoryEntry{ID: row.ID, JoinMethod: row.JoinMethod, ChangedAt: row.ChangedAt.UTC(), Reason: row.Reason}
		if row.FromID != nil {
			entry.FromLeader = &agent.LeaderSummary{ID: *row.FromID, AgentCode: row.FromCode, Name: row.FromName}
		}
		if row.ToID != nil {
			entry.ToLeader = &agent.LeaderSummary{ID: *row.ToID, AgentCode: row.ToCode, Name: row.ToName}
		}
		if row.ActorID != nil {
			entry.ChangedBy = &HistoryActor{ID: *row.ActorID, Name: row.ActorName}
		}
		entries = append(entries, entry)
	}
	return entries, nil
}

func (r *repository) Network(ctx context.Context, ownerID uuid.UUID, byUser bool) ([]NetworkMember, int64, error) {
	members := make([]NetworkMember, 0)
	var accumulated int64
	column := "id"
	if byUser {
		column = "user_id"
	}
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var owner models.Agent
		err := tx.Select("id").Where(clause.Eq{Column: column, Value: ownerID}).Take(&owner).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return apperror.NotFound("Agen")
		}
		if err != nil {
			return fmt.Errorf("read network owner: %w", err)
		}

		if err := tx.Model(&models.SharingProfitEntry{}).
			Select("COALESCE(SUM(omset_delta), 0)").Where("leader_id = ?", owner.ID).
			Scan(&accumulated).Error; err != nil {
			return fmt.Errorf("read accumulated omset: %w", err)
		}

		err = tx.Raw(`
			SELECT m.id AS agent_id, m.agent_code, u.name, m.status,
				to_char(m.joined_at, 'YYYY-MM-DD') AS joined_at, totals.omset
			FROM agents m
			JOIN users u ON u.id = m.user_id
			CROSS JOIN LATERAL (
				SELECT COALESCE(SUM(ce.amount), 0) AS omset
				FROM commission_entries ce
				JOIN sales s ON s.id = ce.sale_id
				WHERE ce.agent_id = m.id AND ce.kind = 'agent'
					AND ((ce.side = 'listing' AND s.listing_leader_id = m.leader_id)
						OR (ce.side = 'closing' AND s.closing_leader_id = m.leader_id))
			) totals
			WHERE m.leader_id = ?
			ORDER BY lower(u.name), m.id
		`, owner.ID).Scan(&members).Error
		if err != nil {
			return fmt.Errorf("read direct members: %w", err)
		}
		return nil
	}, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
	return members, accumulated, err
}
