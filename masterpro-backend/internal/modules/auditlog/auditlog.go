package auditlog

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/response"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/validation"
)

// Query adalah filter GET /audit-logs.
type Query struct {
	Q          string `form:"q" binding:"omitempty,max=100"`
	Action     string `form:"action" binding:"omitempty,max=300"`
	EntityType string `form:"entity_type" binding:"omitempty,max=100"`
	EntityID   string `form:"entity_id" binding:"omitempty,uuid"`
	ActorID    string `form:"actor_id" binding:"omitempty,uuid"`
	From       string `form:"from" binding:"omitempty,datetime=2006-01-02"`
	To         string `form:"to" binding:"omitempty,datetime=2006-01-02"`
}

// Actor pelaku aksi.
type Actor struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

// Item satu baris audit trail.
type Item struct {
	ID          int64           `json:"id"`
	Action      string          `json:"action"`
	EntityType  string          `json:"entity_type"`
	EntityID    *string         `json:"entity_id"`
	EntityLabel *string         `json:"entity_label"`
	Actor       *Actor          `json:"actor"`
	Changes     json.RawMessage `json:"changes"`
	IPAddress   *string         `json:"ip_address"`
	CreatedAt   time.Time       `json:"created_at"`
}

type row struct {
	ID          int64
	Action      string
	EntityType  string
	EntityID    *string
	EntityLabel *string
	ActorID     *string
	ActorName   *string
	Changes     []byte
	IPAddress   *string
	CreatedAt   time.Time
}

// Repository akses data audit.
type Repository struct{ db *gorm.DB }

// NewRepository membuat repository.
func NewRepository(db *gorm.DB) *Repository { return &Repository{db: db} }

func splitList(s string) []string {
	var out []string
	for _, v := range strings.Split(s, ",") {
		if v = strings.TrimSpace(v); v != "" && len(out) < 20 {
			out = append(out, v)
		}
	}
	return out
}

func escapeLike(s string) string {
	return strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(s)
}

// List mengembalikan log terbaru lebih dulu. entityID (opsional) membatasi pada satu entitas.
func (r *Repository) List(ctx context.Context, q Query, p pagination.Params) ([]Item, int64, error) {
	db := r.db.WithContext(ctx).Table("audit_logs al").
		Joins("LEFT JOIN users au ON au.id = al.actor_user_id").
		Joins("LEFT JOIN properties pr ON al.entity_type = 'property' AND pr.id = al.entity_id").
		Joins("LEFT JOIN users eu ON al.entity_type = 'user' AND eu.id = al.entity_id")

	if s := strings.TrimSpace(q.Q); s != "" {
		like := "%" + escapeLike(s) + "%"
		db = db.Where("al.action ILIKE ? OR au.name ILIKE ? OR pr.title ILIKE ? OR pr.code ILIKE ? OR eu.name ILIKE ?", like, like, like, like, like)
	}
	if v := splitList(q.Action); len(v) > 0 {
		db = db.Where("al.action IN ?", v)
	}
	if v := splitList(q.EntityType); len(v) > 0 {
		db = db.Where("al.entity_type IN ?", v)
	}
	if q.EntityID != "" {
		db = db.Where("al.entity_id = ?", q.EntityID)
	}
	if q.ActorID != "" {
		db = db.Where("al.actor_user_id = ?", q.ActorID)
	}
	if q.From != "" {
		db = db.Where("al.created_at >= ?", q.From)
	}
	if q.To != "" {
		db = db.Where("al.created_at < (?::date + 1)", q.To)
	}

	var total int64
	if err := db.Session(&gorm.Session{}).Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var rows []row
	err := db.Select(`al.id, al.action, al.entity_type, al.entity_id::text AS entity_id,
		COALESCE(pr.title || ' (' || pr.code || ')', eu.name) AS entity_label,
		al.actor_user_id::text AS actor_id, au.name AS actor_name, al.changes,
		host(al.ip_address) AS ip_address, al.created_at`).
		Order("al.created_at DESC, al.id DESC").Limit(p.PerPage).Offset(p.Offset()).Scan(&rows).Error
	if err != nil {
		return nil, 0, err
	}
	items := make([]Item, len(rows))
	for i, rw := range rows {
		item := Item{
			ID: rw.ID, Action: rw.Action, EntityType: rw.EntityType, EntityID: rw.EntityID,
			EntityLabel: rw.EntityLabel, IPAddress: rw.IPAddress, CreatedAt: rw.CreatedAt,
			Changes: json.RawMessage("null"),
		}
		if len(rw.Changes) > 0 {
			item.Changes = rw.Changes
		}
		if rw.ActorID != nil {
			name := ""
			if rw.ActorName != nil {
				name = *rw.ActorName
			}
			item.Actor = &Actor{ID: *rw.ActorID, Name: name}
		}
		items[i] = item
	}
	return items, total, nil
}

// Handler HTTP audit trail (admin).
type Handler struct{ repo *Repository }

// NewHandler membuat handler.
func NewHandler(repo *Repository) *Handler { return &Handler{repo: repo} }

// RegisterRoutes mendaftarkan endpoint admin audit.
func RegisterRoutes(admin *gin.RouterGroup, h *Handler) {
	admin.GET("/audit-logs", h.List)
	admin.GET("/properties/:id/audit", h.ListProperty)
}

// List GET /audit-logs (API.md §20.8).
func (h *Handler) List(c *gin.Context) {
	var q Query
	if err := c.ShouldBindQuery(&q); err != nil {
		response.Error(c, validation.FromBindError(err))
		return
	}
	h.respond(c, q)
}

// ListProperty GET /properties/:id/audit (API.md §20.8).
func (h *Handler) ListProperty(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, apperror.NotFound("Listing tidak ditemukan"))
		return
	}
	q := Query{EntityType: "property", EntityID: id.String()}
	h.respond(c, q)
}

func (h *Handler) respond(c *gin.Context, q Query) {
	p := pagination.Parse(c, 25, 100)
	items, total, err := h.repo.List(c.Request.Context(), q, p)
	if err != nil {
		response.Error(c, apperror.Internal(err))
		return
	}
	response.Paginated(c, items, pagination.NewMeta(p, total))
}
