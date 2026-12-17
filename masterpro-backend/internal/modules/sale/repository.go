package sale

import (
	"context"
	"database/sql"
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

type scenario struct {
	property         models.Property
	listing, closing *models.Agent
	leaders          map[uuid.UUID]*models.Agent
}

type Repository interface {
	Preview(ctx context.Context, propertyID uuid.UUID, closingID *uuid.UUID) (scenario, error)
	Confirm(ctx context.Context, propertyID uuid.UUID, closingID *uuid.UUID, actorID uuid.UUID, day time.Time, prepare func(scenario) (prepared, error)) (*models.Sale, error)
	Get(ctx context.Context, propertyID uuid.UUID) (*models.Sale, error)
}

type repository struct {
	db    *gorm.DB
	audit *audit.Logger
}

func NewRepository(db *gorm.DB) Repository {
	return &repository{db: db, audit: audit.New(db)}
}

func (r *repository) Preview(ctx context.Context, propertyID uuid.UUID, closingID *uuid.UUID) (scenario, error) {
	var result scenario
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var err error
		result, err = loadScenario(tx, propertyID, closingID, false)
		return err
	}, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
	return result, err
}

func (r *repository) Confirm(ctx context.Context, propertyID uuid.UUID, closingID *uuid.UUID, actorID uuid.UUID, day time.Time, prepare func(scenario) (prepared, error)) (*models.Sale, error) {
	var result *models.Sale
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := database.LockAgentNetwork(tx, false); err != nil {
			return err
		}
		current, err := loadScenario(tx, propertyID, closingID, true)
		if err != nil {
			return err
		}
		p, err := prepare(current)
		if err != nil {
			return err
		}

		rates, err := json.Marshal(p.calculated.Rates)
		if err != nil {
			return err
		}
		listing, closing := p.preview.Sides[0], p.preview.Sides[1]
		record := models.Sale{
			ID: uuid.New(), PropertyID: propertyID, CreatedBy: actorID,
			PriceSnapshot: p.preview.PriceSnapshot, GrossCommission: p.calculated.GrossCommission,
			ListingAgentID: agentID(listing.Agent), ClosingAgentID: agentID(closing.Agent),
			ListingLeaderID: agentID(listing.Leader), ClosingLeaderID: agentID(closing.Leader),
			RatesSnapshot: rates, SoldAt: soldDate(day),
		}
		if err := tx.Create(&record).Error; err != nil {
			return err
		}
		if err := writeEntries(tx, record.ID, p.calculated); err != nil {
			return err
		}
		if err := tx.Model(&current.property).Updates(map[string]any{
			"availability": models.AvailabilitySold, "visibility": models.VisibilityHidden,
			"closed_at": record.SoldAt, "updated_by": actorID,
		}).Error; err != nil {
			return err
		}
		if err := r.audit.RecordRequired(ctx, tx, audit.Entry{
			ActorID: &actorID, EntityID: &record.ID, EntityType: "sale", Action: "sale.confirmed",
			Changes: map[string]any{"property_id": propertyID, "gross_commission": record.GrossCommission},
		}); err != nil {
			return err
		}
		result, err = readDetail(tx, propertyID)
		return err
	})
	return result, err
}

func (r *repository) Get(ctx context.Context, propertyID uuid.UUID) (*models.Sale, error) {
	return readDetail(r.db.WithContext(ctx), propertyID)
}

func loadScenario(tx *gorm.DB, propertyID uuid.UUID, closingID *uuid.UUID, lock bool) (scenario, error) {
	var result scenario
	propertyQuery := tx.Select("id", "slug", "code", "title", "listing_type", "status", "availability", "published_at", "price", "commission_gross_bps", "commission_listing_side_bps", "commission_agent_bps", "listing_agent_id", "original_listing_agent_id", "created_at")
	if lock {
		propertyQuery = propertyQuery.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	if err := propertyQuery.Where("id = ?", propertyID).Take(&result.property).Error; err != nil {
		return scenario{}, err
	}
	var exists bool
	if err := tx.Raw("SELECT EXISTS (SELECT 1 FROM sales WHERE property_id = ?)", propertyID).Scan(&exists).Error; err != nil {
		return scenario{}, err
	}
	if exists {
		return scenario{}, apperror.Conflict("PROPERTY_ALREADY_SOLD", "Penjualan properti ini sudah tercatat")
	}

	listingID := result.property.ListingAgentID
	if listingID == nil {
		listingID = result.property.OriginalListingAgentID
	}
	ids := make([]uuid.UUID, 0, 2)
	for _, id := range []*uuid.UUID{listingID, closingID} {
		if id != nil {
			ids = append(ids, *id)
		}
	}
	if len(ids) == 0 {
		return result, nil
	}

	participants, err := loadAgents(tx, ids, lock)
	if err != nil {
		return scenario{}, err
	}
	if listingID != nil {
		result.listing = participants[*listingID]
	}
	if closingID != nil {
		result.closing = participants[*closingID]
	}
	leaderIDs := make([]uuid.UUID, 0, 2)
	for _, participant := range participants {
		if participant.LeaderID != nil {
			leaderIDs = append(leaderIDs, *participant.LeaderID)
		}
	}
	if len(leaderIDs) > 0 {
		result.leaders, err = loadAgents(tx, leaderIDs, false)
	}
	return result, err
}

func loadAgents(tx *gorm.DB, ids []uuid.UUID, lock bool) (map[uuid.UUID]*models.Agent, error) {
	query := tx.Select("id", "user_id", "agent_code", "leader_id", "status", "exited_at").
		Preload("User", func(db *gorm.DB) *gorm.DB { return db.Select("id", "name", "status") }).
		Where("id IN ?", ids).Order("id")
	if lock {
		query = query.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	var rows []models.Agent
	if err := query.Find(&rows).Error; err != nil {
		return nil, err
	}
	result := make(map[uuid.UUID]*models.Agent, len(rows))
	for i := range rows {
		result[rows[i].ID] = &rows[i]
	}
	return result, nil
}

func writeEntries(tx *gorm.DB, saleID uuid.UUID, result commission.Result) error {
	entries := make([]models.CommissionEntry, 0, 8)
	omset := make([]models.SharingProfitEntry, 0, 2)
	for _, side := range result.Sides {
		for _, entry := range side.Entries {
			var id *uuid.UUID
			if entry.AgentID != uuid.Nil {
				id = &entry.AgentID
			}
			entries = append(entries, models.CommissionEntry{
				ID: uuid.New(), SaleID: saleID, Side: string(side.Side), Kind: string(entry.Kind),
				BeneficiaryType: string(entry.Beneficiary), AgentID: id, Amount: entry.Amount, Status: "unpaid",
			})
		}
		if side.Omset != nil {
			omset = append(omset, models.SharingProfitEntry{
				ID: uuid.New(), LeaderID: side.Omset.LeaderID, SaleID: &saleID, OmsetDelta: side.Omset.Amount,
			})
		}
	}
	if len(entries) > 0 {
		if err := tx.Create(&entries).Error; err != nil {
			return err
		}
	}
	if len(omset) > 0 {
		return tx.Create(&omset).Error
	}
	return nil
}

func readDetail(tx *gorm.DB, propertyID uuid.UUID) (*models.Sale, error) {
	var record models.Sale
	userName := func(db *gorm.DB) *gorm.DB { return db.Select("id", "name") }
	err := tx.Preload("Property", func(db *gorm.DB) *gorm.DB {
		return db.Unscoped().Select("id", "slug", "code", "title")
	}).Preload("ListingAgent.User", userName).Preload("ClosingAgent.User", userName).
		Preload("ListingLeader.User", userName).Preload("ClosingLeader.User", userName).Preload("Creator", userName).
		Preload("Entries", func(db *gorm.DB) *gorm.DB { return db.Order("side, kind") }).
		Where("property_id = ?", propertyID).Take(&record).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, apperror.NotFound("Penjualan")
	}
	return &record, err
}

// soldDate menyimpan tanggal terjual (hari WIB) sebagai tengah malam UTC pada tanggal yang sama,
// sehingga sales.sold_at dan properties.closed_at menunjuk hari yang sama (API.md §14.2).
func soldDate(day time.Time) time.Time {
	return time.Date(day.Year(), day.Month(), day.Day(), 0, 0, 0, 0, time.UTC)
}

func agentID(agent *AgentRef) *uuid.UUID {
	if agent == nil {
		return nil
	}
	return &agent.ID
}
