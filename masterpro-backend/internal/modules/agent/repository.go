package agent

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"strings"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"github.com/bidtech-solutions/masterpro/backend/internal/audit"
	"github.com/bidtech-solutions/masterpro/backend/internal/database"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
)

type Repository interface {
	CreateWithUserTx(ctx context.Context, u *models.User, a *models.Agent, actorID uuid.UUID) error
	List(ctx context.Context, f ListFilter, p pagination.Params) ([]models.Agent, int64, error)
	GetByID(ctx context.Context, id uuid.UUID) (*models.Agent, error)
	PreviewExit(ctx context.Context, id uuid.UUID, exitedAt string) (ExitPreview, error)
	Exit(ctx context.Context, id, actorID uuid.UUID, input exitInput) (*models.Agent, []string, error)
	GetByUserID(ctx context.Context, userID uuid.UUID) (*models.Agent, error)
	GetListingCounts(ctx context.Context, agentIDs []uuid.UUID) (map[uuid.UUID]AgentListingCounts, error)
	Update(ctx context.Context, a *models.Agent, u *models.User) error
	UpdateAvatar(ctx context.Context, userID uuid.UUID, avatarKey string) error
	ListOptions(ctx context.Context, query string, status string) ([]AgentOptionResponse, error)
	IsEmailTaken(ctx context.Context, email string, excludeUserID *uuid.UUID) (bool, error)
	ListPublic(ctx context.Context) ([]PublicAgentRow, int64, error)
	GetPublicBySlug(ctx context.Context, slug string) (*PublicAgentRow, error)
	CountPublicListings(ctx context.Context, agentID *uuid.UUID) (PublicListingCounts, error)
}

type repository struct {
	db    *gorm.DB
	audit *audit.Logger
}

func NewRepository(db *gorm.DB) Repository {
	return &repository{db: db, audit: audit.New(db)}
}

func (r *repository) CreateWithUserTx(ctx context.Context, u *models.User, a *models.Agent, actorID uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var leader *models.Agent
		if a.LeaderID != nil {
			if err := database.LockAgentNetwork(tx, false); err != nil {
				return err
			}
			leader = &models.Agent{}
			err := tx.Clauses(clause.Locking{Strength: "SHARE"}).Preload("User").
				Where("id = ? AND status = ?", *a.LeaderID, models.AgentActive).First(leader).Error
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return apperror.New(http.StatusUnprocessableEntity, apperror.CodeLeaderInvalid, "Leader harus merupakan agen aktif")
			}
			if err != nil {
				return fmt.Errorf("load active leader: %w", err)
			}
		}

		// 1. Generate kode agen dari sequence agent_code_seq: "AG-" + lpad(4)
		var seqVal int64
		if err := tx.Raw("SELECT nextval('agent_code_seq')").Scan(&seqVal).Error; err != nil {
			return fmt.Errorf("nextval agent_code_seq: %w", err)
		}
		a.AgentCode = fmt.Sprintf("AG-%04d", seqVal)

		// 2. Simpan user
		if err := tx.Create(u).Error; err != nil {
			if errors.Is(err, gorm.ErrDuplicatedKey) {
				return apperror.Conflict(apperror.CodeEmailTaken, "Email perusahaan sudah digunakan oleh akun lain")
			}
			return fmt.Errorf("create user: %w", err)
		}

		// 3. Simpan agen
		a.UserID = u.ID
		if err := tx.Create(a).Error; err != nil {
			return fmt.Errorf("create agent: %w", err)
		}

		if err := tx.Exec(`INSERT INTO leader_change_logs (agent_id, to_leader_id, changed_by, join_method)
			VALUES (?, ?, ?, ?)`, a.ID, a.LeaderID, actorID, a.JoinMethod).Error; err != nil {
			return fmt.Errorf("record leader assignment: %w", err)
		}
		a.Leader = leader
		return nil
	})
}

func withNetworkDetails(db *gorm.DB) *gorm.DB {
	return db.Select("agents.*, (SELECT count(*) FROM agents AS member_agent WHERE member_agent.leader_id = agents.id) AS member_count").
		Preload("User").Preload("Leader.User")
}

func (r *repository) List(ctx context.Context, f ListFilter, p pagination.Params) ([]models.Agent, int64, error) {
	db := r.db.WithContext(ctx).Model(&models.Agent{}).Joins("JOIN users ON users.id = agents.user_id")

	if q := strings.TrimSpace(f.Query); q != "" {
		pattern := "%" + strings.ToLower(q) + "%"
		db = db.Where(
			"lower(users.name) LIKE ? OR lower(users.email) LIKE ? OR lower(agents.agent_code) LIKE ? OR agents.whatsapp_number LIKE ?",
			pattern, pattern, pattern, pattern,
		)
	}

	if st := strings.TrimSpace(f.Status); st != "" && st != "all" {
		statuses := strings.Split(st, ",")
		for i := range statuses {
			statuses[i] = strings.TrimSpace(statuses[i])
		}
		db = db.Where("agents.status::text IN ?", statuses)
	}
	switch f.LeaderID {
	case "":
	case "company":
		db = db.Where("agents.leader_id IS NULL")
	default:
		db = db.Where("agents.leader_id = ?", f.LeaderID)
	}

	var total int64
	if err := db.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	orderClause := "agents.created_at DESC"
	switch f.Sort {
	case "name":
		orderClause = "users.name ASC"
	case "oldest":
		orderClause = "agents.created_at ASC"
	case "members":
		orderClause = "member_count DESC"
	case "listings":
		orderClause = "(SELECT count(*) FROM properties WHERE listing_agent_id = agents.id AND deleted_at IS NULL) DESC"
	}

	var agents []models.Agent
	err := withNetworkDetails(db).
		Order(orderClause).
		Order("agents.id").
		Offset(p.Offset()).
		Limit(p.PerPage).
		Find(&agents).Error

	return agents, total, err
}

func (r *repository) GetByID(ctx context.Context, id uuid.UUID) (*models.Agent, error) {
	var a models.Agent
	err := withNetworkDetails(r.db.WithContext(ctx)).Where("id = ?", id).First(&a).Error
	if err != nil {
		return nil, err
	}
	return &a, nil
}

func (r *repository) GetByUserID(ctx context.Context, userID uuid.UUID) (*models.Agent, error) {
	var a models.Agent
	err := r.db.WithContext(ctx).Preload("User").Where("user_id = ?", userID).First(&a).Error
	if err != nil {
		return nil, err
	}
	return &a, nil
}

func (r *repository) GetListingCounts(ctx context.Context, agentIDs []uuid.UUID) (map[uuid.UUID]AgentListingCounts, error) {
	result := make(map[uuid.UUID]AgentListingCounts, len(agentIDs))
	if len(agentIDs) == 0 {
		return result, nil
	}

	type statusRow struct {
		AgentID uuid.UUID
		Status  string
		Total   int
	}

	var rows []statusRow
	err := r.db.WithContext(ctx).
		Table("properties").
		Select("listing_agent_id AS agent_id, status, count(*) as total").
		Where("listing_agent_id IN ? AND deleted_at IS NULL", agentIDs).
		Group("listing_agent_id, status").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}

	for _, id := range agentIDs {
		result[id] = AgentListingCounts{}
	}

	for _, r := range rows {
		counts := result[r.AgentID]
		counts.Total += r.Total
		switch r.Status {
		case "draft":
			counts.Draft = r.Total
		case "active":
			counts.Active = r.Total
		case "sold":
			counts.Sold = r.Total
		case "rented":
			counts.Rented = r.Total
		case "inactive":
			counts.Inactive = r.Total
		}
		result[r.AgentID] = counts
	}

	return result, nil
}

func (r *repository) Update(ctx context.Context, a *models.Agent, u *models.User) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if u != nil {
			if err := database.GuardAgentActivation(tx, u); err != nil {
				return err
			}
			if err := tx.Omit("Agent").Save(u).Error; err != nil {
				return err
			}
		}
		if a != nil {
			if err := tx.Omit("Leader", "LeaderID", "JoinMethod", "Status", "ExitedAt").Save(a).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *repository) UpdateAvatar(ctx context.Context, userID uuid.UUID, avatarKey string) error {
	return r.db.WithContext(ctx).
		Model(&models.User{}).
		Where("id = ?", userID).
		Update("avatar_key", avatarKey).Error
}

func (r *repository) ListOptions(ctx context.Context, query string, status string) ([]AgentOptionResponse, error) {
	db := r.db.WithContext(ctx).
		Table("agents").
		Select("agents.id, agents.agent_code, users.name, users.status").
		Joins("JOIN users ON users.id = agents.user_id").Where("agents.status <> ?", models.AgentExited)

	if q := strings.TrimSpace(query); q != "" {
		pattern := "%" + strings.ToLower(q) + "%"
		db = db.Where("lower(users.name) LIKE ? OR lower(agents.agent_code) LIKE ?", pattern, pattern)
	}

	if st := strings.TrimSpace(status); st != "" {
		db = db.Where("users.status = ?", st)
	} else {
		db = db.Where("users.status = 'active'")
	}

	var opts []AgentOptionResponse
	err := db.Order("users.name ASC").Scan(&opts).Error
	return opts, err
}

func (r *repository) IsEmailTaken(ctx context.Context, email string, excludeUserID *uuid.UUID) (bool, error) {
	db := r.db.WithContext(ctx).Model(&models.User{}).Where("lower(email) = lower(?)", strings.TrimSpace(email))
	if excludeUserID != nil {
		db = db.Where("id <> ?", *excludeUserID)
	}
	var count int64
	err := db.Count(&count).Error
	return count > 0, err
}

// publicListingCountSQL menghitung listing tayang (PRD §7.2) milik agen beralias `ag`.
const publicListingCountSQL = "SELECT COUNT(*) FROM properties p WHERE p.listing_agent_id = ag.id AND " + models.PublicVisibleSQL

// ListPublic mengembalikan agen aktif beserta jumlah listing tayang, dan jumlah listing tayang perusahaan (API.md §7.11).
func (r *repository) ListPublic(ctx context.Context) ([]PublicAgentRow, int64, error) {
	var rows []PublicAgentRow
	err := r.db.WithContext(ctx).Table("agents ag").
		Select("ag.id, ag.slug, us.name, us.avatar_key, ag.whatsapp_number, ("+publicListingCountSQL+") AS public_listing_count").
		Joins("JOIN users us ON us.id = ag.user_id").
		Where("ag.status = ? AND us.status = ?", models.AgentActive, models.UserActive).
		Order("public_listing_count DESC, us.name ASC, ag.id ASC").
		Scan(&rows).Error
	if err != nil {
		return nil, 0, fmt.Errorf("list public agents: %w", err)
	}
	var company int64
	err = r.db.WithContext(ctx).Table("properties p").
		Where("p.listing_agent_id IS NULL").Where(models.PublicVisibleSQL).
		Count(&company).Error
	if err != nil {
		return nil, 0, fmt.Errorf("count company listings: %w", err)
	}
	return rows, company, nil
}

// GetPublicBySlug mengambil agen aktif berdasarkan slug profil; gorm.ErrRecordNotFound bila tidak ada/tidak aktif.
func (r *repository) GetPublicBySlug(ctx context.Context, slug string) (*PublicAgentRow, error) {
	var rows []PublicAgentRow
	err := r.db.WithContext(ctx).Table("agents ag").
		Select("ag.id, ag.slug, us.name, us.avatar_key, ag.whatsapp_number").
		Joins("JOIN users us ON us.id = ag.user_id").
		Where("ag.slug = ? AND ag.status = ? AND us.status = ?", slug, models.AgentActive, models.UserActive).
		Limit(1).Scan(&rows).Error
	if err != nil {
		return nil, fmt.Errorf("get public agent: %w", err)
	}
	if len(rows) == 0 {
		return nil, gorm.ErrRecordNotFound
	}
	return &rows[0], nil
}

// CountPublicListings menghitung listing tayang (PRD §7.2) per jenis listing; agentID nil = listing perusahaan.
func (r *repository) CountPublicListings(ctx context.Context, agentID *uuid.UUID) (PublicListingCounts, error) {
	var c PublicListingCounts
	db := r.db.WithContext(ctx).Table("properties p").
		Select("COUNT(*) AS total, COUNT(*) FILTER (WHERE p.listing_type = 'sale') AS sale, COUNT(*) FILTER (WHERE p.listing_type = 'rent') AS rent").
		Where(models.PublicVisibleSQL)
	if agentID == nil {
		db = db.Where("p.listing_agent_id IS NULL")
	} else {
		db = db.Where("p.listing_agent_id = ?", *agentID)
	}
	if err := db.Scan(&c).Error; err != nil {
		return c, fmt.Errorf("count public listings: %w", err)
	}
	return c, nil
}
