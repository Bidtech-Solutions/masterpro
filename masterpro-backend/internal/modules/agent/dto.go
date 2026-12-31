package agent

import (
	"time"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
)

// CreateAgentRequest payload untuk POST /agents (docs/API.md §11.3)
type CreateAgentRequest struct {
	Name           string            `json:"name" binding:"required,min=2,max=120"`
	Email          string            `json:"email" binding:"required,email,max=160"`
	Phone          *string           `json:"phone" binding:"omitempty,max=20"`
	Password       string            `json:"password" binding:"required,min=8,max=72"`
	WhatsappNumber string            `json:"whatsapp_number" binding:"required"`
	Bio            *string           `json:"bio"`
	ServiceArea    *string           `json:"service_area" binding:"omitempty,max=160"`
	JoinedAt       *string           `json:"joined_at"` // YYYY-MM-DD
	JoinMethod     models.JoinMethod `json:"join_method"`
	LeaderID       *string           `json:"leader_id"`
	Confirm        bool              `json:"confirm"`
}

// UpdateAgentRequest payload untuk PATCH /agents/{id} (docs/API.md §11.5)
type UpdateAgentRequest struct {
	Name           *string `json:"name" binding:"omitempty,min=2,max=120"`
	Email          *string `json:"email" binding:"omitempty,email,max=160"`
	Phone          *string `json:"phone" binding:"omitempty,max=20"`
	Status         *string `json:"status" binding:"omitempty,oneof=active inactive"`
	WhatsappNumber *string `json:"whatsapp_number"`
	Bio            *string `json:"bio"`
	ServiceArea    *string `json:"service_area" binding:"omitempty,max=160"`
	JoinedAt       *string `json:"joined_at"`
}

// AgentResponse representasi agen lengkap
type AgentResponse struct {
	ID             uuid.UUID          `json:"id"`
	AgentCode      string             `json:"agent_code"`
	WhatsappNumber string             `json:"whatsapp_number"`
	Bio            *string            `json:"bio"`
	ServiceArea    *string            `json:"service_area"`
	JoinedAt       *string            `json:"joined_at"`
	Status         models.AgentStatus `json:"status"`
	JoinMethod     models.JoinMethod  `json:"join_method"`
	Leader         *LeaderSummary     `json:"leader"`
	MemberCount    int                `json:"member_count"`
	ExitedAt       *time.Time         `json:"exited_at"`
	User           AgentUserResponse  `json:"user"`
	ListingCounts  AgentListingCounts `json:"listing_counts"`
	CreatedAt      time.Time          `json:"created_at"`
	UpdatedAt      time.Time          `json:"updated_at"`
}

type LeaderSummary struct {
	ID        uuid.UUID `json:"id"`
	AgentCode string    `json:"agent_code"`
	Name      string    `json:"name"`
}

// AgentUserResponse data akun user milik agen
type AgentUserResponse struct {
	ID          uuid.UUID  `json:"id"`
	Name        string     `json:"name"`
	Email       string     `json:"email"`
	Phone       *string    `json:"phone"`
	Status      string     `json:"status"`
	AvatarURL   *string    `json:"avatar_url"`
	LastLoginAt *time.Time `json:"last_login_at"`
}

// AgentListingCounts rincian jumlah listing milik agen
type AgentListingCounts struct {
	Total    int `json:"total"`
	Draft    int `json:"draft"`
	Active   int `json:"active"`
	Sold     int `json:"sold"`
	Rented   int `json:"rented"`
	Inactive int `json:"inactive"`
}

// AgentOptionResponse untuk dropdown pilihan agen (docs/API.md §11.2)
type AgentOptionResponse struct {
	ID        uuid.UUID `json:"id"`
	AgentCode string    `json:"agent_code"`
	Name      string    `json:"name"`
	Status    string    `json:"status"`
}

// ListFilter parameter pencarian dan penyaringan agen
type ListFilter struct {
	Query    string
	Status   string
	LeaderID string
	Sort     string
}

// PublicAgentRow baris direktori agen publik dari repository.
type PublicAgentRow struct {
	ID             uuid.UUID
	Slug           string
	Name           string
	AvatarKey      *string
	WhatsappNumber string
	ListingCounts  PublicListingCounts `gorm:"embedded"`
}

// PublicAgent kartu direktori agen di website (docs/API.md §7.11). Tanpa email, kode agen, leader, atau data komisi.
type PublicAgent struct {
	ID             uuid.UUID           `json:"id"`
	Slug           string              `json:"slug"`
	Name           string              `json:"name"`
	PhotoURL       *string             `json:"photo_url"`
	WhatsappNumber string              `json:"whatsapp_number"`
	ListingCounts  PublicListingCounts `json:"listing_counts"`
}

// PublicDirectory respons GET /public/agents (docs/API.md §7.11).
type PublicDirectory struct {
	CompanyListingCounts PublicListingCounts `json:"company_listing_counts"`
	Agents               []PublicAgent       `json:"agents"`
}

// CompanySlug slug profil kantor MasterPro (dicadangkan oleh migrasi 000008, API.md §7.12).
const CompanySlug = "masterpro"

// PublicListingCounts jumlah listing tayang per jenis listing (API.md §7.11, §7.12).
type PublicListingCounts struct {
	Total int64 `json:"total"`
	Sale  int64 `json:"sale"`
	Rent  int64 `json:"rent"`
}

// PublicProfile respons GET /public/agents/{slug} (API.md §7.12). Kind "company" = profil kantor.
type PublicProfile struct {
	Kind           string              `json:"kind"`
	ID             *uuid.UUID          `json:"id"`
	Slug           string              `json:"slug"`
	Name           string              `json:"name"`
	PhotoURL       *string             `json:"photo_url"`
	WhatsappNumber *string             `json:"whatsapp_number"`
	ListingCounts  PublicListingCounts `json:"listing_counts"`
}
