package agent

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/security"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/validation"
	"github.com/bidtech-solutions/masterpro/backend/internal/revalidate"
	"github.com/bidtech-solutions/masterpro/backend/internal/storage"
)

var whatsappRegex = regexp.MustCompile(`^62[0-9]{8,13}$`)

type Service interface {
	Create(ctx context.Context, actorID uuid.UUID, req CreateAgentRequest) (*AgentResponse, error)
	List(ctx context.Context, f ListFilter, p pagination.Params) ([]AgentResponse, pagination.Meta, error)
	GetByID(ctx context.Context, id uuid.UUID) (*AgentResponse, error)
	PreviewExit(ctx context.Context, id uuid.UUID, req PreviewExitRequest) (ExitPreview, error)
	Exit(ctx context.Context, id, actorID uuid.UUID, req ExitRequest) (*AgentResponse, error)
	Update(ctx context.Context, id uuid.UUID, req UpdateAgentRequest) (*AgentResponse, error)
	ListOptions(ctx context.Context, query string, status string) ([]AgentOptionResponse, error)
	UploadPhoto(ctx context.Context, id uuid.UUID, r io.Reader, filename string, size int64, contentType string) (*AgentResponse, error)
	ListPublic(ctx context.Context) (*PublicDirectory, error)
	GetPublicProfile(ctx context.Context, slug string) (*PublicProfile, error)
}

type service struct {
	repo           Repository
	store          *storage.Client
	mediaPublicURL string
	reval          *revalidate.Client
}

func NewService(repo Repository, store *storage.Client, mediaPublicURL string, reval *revalidate.Client) Service {
	return &service{
		repo:           repo,
		store:          store,
		mediaPublicURL: strings.TrimRight(mediaPublicURL, "/"),
		reval:          reval,
	}
}

func (s *service) normalizeWhatsApp(input string) (string, error) {
	// Buang spasi, strip, tanda tambah
	cleaned := strings.ReplaceAll(input, " ", "")
	cleaned = strings.ReplaceAll(cleaned, "-", "")
	cleaned = strings.ReplaceAll(cleaned, "+", "")

	if strings.HasPrefix(cleaned, "0") {
		cleaned = "62" + cleaned[1:]
	} else if strings.HasPrefix(cleaned, "8") {
		cleaned = "62" + cleaned
	}

	if !whatsappRegex.MatchString(cleaned) {
		return "", apperror.Validation(apperror.FieldError{
			Field:   "whatsapp_number",
			Code:    "INVALID_FORMAT",
			Message: "Format nomor WhatsApp tidak valid (contoh: 6281234567890)",
		})
	}
	return cleaned, nil
}

func (s *service) Create(ctx context.Context, actorID uuid.UUID, req CreateAgentRequest) (*AgentResponse, error) {
	if !req.Confirm {
		return nil, apperror.New(http.StatusUnprocessableEntity, apperror.CodeConfirmationRequired, "Konfirmasi penempatan leader terlebih dahulu")
	}
	leaderID, err := validation.LeaderPlacement(req.JoinMethod, req.LeaderID)
	if err != nil {
		return nil, err
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	if email == "" {
		return nil, apperror.Validation(apperror.FieldError{
			Field:   "email",
			Code:    "REQUIRED",
			Message: "Email wajib diisi",
		})
	}

	taken, err := s.repo.IsEmailTaken(ctx, email, nil)
	if err != nil {
		return nil, fmt.Errorf("check email: %w", err)
	}
	if taken {
		return nil, apperror.New(http.StatusConflict, apperror.CodeEmailTaken, "Email perusahaan sudah digunakan oleh akun lain")
	}

	whatsapp, err := s.normalizeWhatsApp(req.WhatsappNumber)
	if err != nil {
		return nil, err
	}

	if !validation.IsStrongPassword(req.Password) {
		return nil, apperror.Validation(apperror.FieldError{
			Field:   "password",
			Code:    "password_weak",
			Message: "Password wajib 8–72 karakter dengan huruf besar, huruf kecil, angka, dan karakter spesial",
		})
	}
	hash, err := security.HashPassword(req.Password)
	if err != nil {
		return nil, fmt.Errorf("hash password: %w", err)
	}

	now := time.Now().UTC()
	userID := uuid.New()
	agentID := uuid.New()

	var phone *string
	if req.Phone != nil && strings.TrimSpace(*req.Phone) != "" {
		p := strings.TrimSpace(*req.Phone)
		phone = &p
	}

	u := models.User{
		ID:                userID,
		Name:              strings.TrimSpace(req.Name),
		Email:             email,
		Phone:             phone,
		PasswordHash:      hash,
		Role:              models.RoleAgent,
		Status:            models.UserActive,
		PasswordChangedAt: now,
		CreatedAt:         now,
		UpdatedAt:         now,
	}

	var joinedAt *time.Time
	if req.JoinedAt != nil && strings.TrimSpace(*req.JoinedAt) != "" {
		t, err := time.Parse("2006-01-02", strings.TrimSpace(*req.JoinedAt))
		if err == nil {
			joinedAt = &t
		}
	} else {
		joinedAt = &now
	}

	a := models.Agent{
		ID:             agentID,
		UserID:         userID,
		WhatsappNumber: whatsapp,
		Bio:            req.Bio,
		ServiceArea:    req.ServiceArea,
		JoinedAt:       joinedAt,
		LeaderID:       leaderID,
		JoinMethod:     req.JoinMethod,
		Status:         models.AgentActive,
		CreatedAt:      now,
		UpdatedAt:      now,
	}

	if err := s.repo.CreateWithUserTx(ctx, &u, &a, actorID); err != nil {
		return nil, fmt.Errorf("create agent tx: %w", err)
	}

	a.User = &u
	return s.toResponse(&a, AgentListingCounts{}), nil
}

func (s *service) List(ctx context.Context, f ListFilter, p pagination.Params) ([]AgentResponse, pagination.Meta, error) {
	if f.LeaderID != "" && f.LeaderID != "company" {
		id, err := uuid.Parse(f.LeaderID)
		if err != nil || id == uuid.Nil {
			return nil, pagination.Meta{}, apperror.Validation(apperror.FieldError{
				Field: "leader_id", Code: "invalid", Message: "Pilih leader yang valid",
			})
		}
		f.LeaderID = id.String()
	}
	agents, total, err := s.repo.List(ctx, f, p)
	if err != nil {
		return nil, pagination.Meta{}, fmt.Errorf("list agents: %w", err)
	}

	agentIDs := make([]uuid.UUID, len(agents))
	for i, ag := range agents {
		agentIDs[i] = ag.ID
	}

	counts, err := s.repo.GetListingCounts(ctx, agentIDs)
	if err != nil {
		// Log and continue with empty counts
		counts = make(map[uuid.UUID]AgentListingCounts)
	}

	responses := make([]AgentResponse, len(agents))
	for i, ag := range agents {
		cnt := counts[ag.ID]
		responses[i] = *s.toResponse(&ag, cnt)
	}

	totalPages := 0
	if p.PerPage > 0 {
		totalPages = int((total + int64(p.PerPage) - 1) / int64(p.PerPage))
	}

	meta := pagination.Meta{
		Page:       p.Page,
		PerPage:    p.PerPage,
		Total:      total,
		TotalPages: totalPages,
	}

	return responses, meta, nil
}

func (s *service) GetByID(ctx context.Context, id uuid.UUID) (*AgentResponse, error) {
	ag, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, apperror.NotFound("Agen")
	}

	countsMap, _ := s.repo.GetListingCounts(ctx, []uuid.UUID{id})
	return s.toResponse(ag, countsMap[id]), nil
}

func (s *service) Update(ctx context.Context, id uuid.UUID, req UpdateAgentRequest) (*AgentResponse, error) {
	ag, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, apperror.NotFound("Agen")
	}

	u := ag.User
	now := time.Now().UTC()

	if req.Name != nil && strings.TrimSpace(*req.Name) != "" {
		u.Name = strings.TrimSpace(*req.Name)
	}

	if req.Email != nil && strings.TrimSpace(*req.Email) != "" {
		email := strings.ToLower(strings.TrimSpace(*req.Email))
		if email != strings.ToLower(u.Email) {
			taken, err := s.repo.IsEmailTaken(ctx, email, &u.ID)
			if err != nil {
				return nil, fmt.Errorf("check email: %w", err)
			}
			if taken {
				return nil, apperror.New(http.StatusConflict, apperror.CodeEmailTaken, "Email perusahaan sudah digunakan")
			}
			u.Email = email
		}
	}

	if req.Phone != nil {
		p := strings.TrimSpace(*req.Phone)
		u.Phone = &p
	}

	if req.Status != nil {
		u.Status = models.UserStatus(*req.Status)
		if ag.Status != models.AgentExited {
			ag.Status = models.AgentStatus(u.Status)
		}
	}

	if req.WhatsappNumber != nil && strings.TrimSpace(*req.WhatsappNumber) != "" {
		wa, err := s.normalizeWhatsApp(*req.WhatsappNumber)
		if err != nil {
			return nil, err
		}
		ag.WhatsappNumber = wa
	}

	if req.Bio != nil {
		ag.Bio = req.Bio
	}

	if req.ServiceArea != nil {
		ag.ServiceArea = req.ServiceArea
	}

	if req.JoinedAt != nil && strings.TrimSpace(*req.JoinedAt) != "" {
		t, err := time.Parse("2006-01-02", strings.TrimSpace(*req.JoinedAt))
		if err == nil {
			ag.JoinedAt = &t
		}
	}

	u.UpdatedAt = now
	ag.UpdatedAt = now

	if err := s.repo.Update(ctx, ag, u); err != nil {
		return nil, fmt.Errorf("update agent: %w", err)
	}

	countsMap, _ := s.repo.GetListingCounts(ctx, []uuid.UUID{id})
	return s.toResponse(ag, countsMap[id]), nil
}

func (s *service) ListOptions(ctx context.Context, query string, status string) ([]AgentOptionResponse, error) {
	return s.repo.ListOptions(ctx, query, status)
}

func (s *service) UploadPhoto(ctx context.Context, id uuid.UUID, r io.Reader, filename string, size int64, contentType string) (*AgentResponse, error) {
	ag, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, apperror.NotFound("Agen")
	}

	if s.store == nil {
		return nil, apperror.New(http.StatusServiceUnavailable, apperror.CodeServiceUnavailable, "Penyimpanan media belum dikonfigurasi")
	}

	ext := ".jpg"
	if strings.Contains(contentType, "png") {
		ext = ".png"
	} else if strings.Contains(contentType, "webp") {
		ext = ".webp"
	}

	key := fmt.Sprintf("avatars/%s-%d%s", ag.UserID.String(), time.Now().Unix(), ext)
	if err := s.store.Put(ctx, key, contentType, r, size); err != nil {
		return nil, fmt.Errorf("upload avatar: %w", err)
	}

	if err := s.repo.UpdateAvatar(ctx, ag.UserID, key); err != nil {
		return nil, fmt.Errorf("update avatar key: %w", err)
	}

	ag.User.AvatarKey = &key
	countsMap, _ := s.repo.GetListingCounts(ctx, []uuid.UUID{id})
	return s.toResponse(ag, countsMap[id]), nil
}

func (s *service) toResponse(ag *models.Agent, counts AgentListingCounts) *AgentResponse {
	var joinedAtStr *string
	if ag.JoinedAt != nil {
		str := ag.JoinedAt.Format("2006-01-02")
		joinedAtStr = &str
	}

	var avatarURL *string
	if ag.User != nil && ag.User.AvatarKey != nil && *ag.User.AvatarKey != "" {
		if strings.HasPrefix(*ag.User.AvatarKey, "http") {
			avatarURL = ag.User.AvatarKey
		} else if s.mediaPublicURL != "" {
			url := fmt.Sprintf("%s/%s", s.mediaPublicURL, *ag.User.AvatarKey)
			avatarURL = &url
		}
	}

	var userResp AgentUserResponse
	if ag.User != nil {
		userResp = AgentUserResponse{
			ID:          ag.User.ID,
			Name:        ag.User.Name,
			Email:       ag.User.Email,
			Phone:       ag.User.Phone,
			Status:      string(ag.User.Status),
			AvatarURL:   avatarURL,
			LastLoginAt: ag.User.LastLoginAt,
		}
	}

	var leader *LeaderSummary
	if ag.Leader != nil && ag.Leader.User != nil {
		leader = &LeaderSummary{ID: ag.Leader.ID, AgentCode: ag.Leader.AgentCode, Name: ag.Leader.User.Name}
	}

	return &AgentResponse{
		ID:             ag.ID,
		AgentCode:      ag.AgentCode,
		WhatsappNumber: ag.WhatsappNumber,
		Bio:            ag.Bio,
		ServiceArea:    ag.ServiceArea,
		JoinedAt:       joinedAtStr,
		JoinMethod:     ag.JoinMethod,
		Status:         ag.Status,
		Leader:         leader,
		MemberCount:    ag.MemberCount,
		ExitedAt:       ag.ExitedAt,
		User:           userResp,
		ListingCounts:  counts,
		CreatedAt:      ag.CreatedAt,
		UpdatedAt:      ag.UpdatedAt,
	}
}

// ListPublic direktori agen untuk halaman Agen website (PRD §5.5.1, API.md §7.11).
func (s *service) ListPublic(ctx context.Context) (*PublicDirectory, error) {
	rows, err := s.repo.ListPublic(ctx)
	if err != nil {
		return nil, apperror.Internal(err)
	}
	company, err := s.repo.CountPublicListings(ctx, nil)
	if err != nil {
		return nil, apperror.Internal(err)
	}
	agents := make([]PublicAgent, len(rows))
	for i, row := range rows {
		agents[i] = PublicAgent{
			ID:             row.ID,
			Slug:           row.Slug,
			Name:           row.Name,
			PhotoURL:       s.avatarURL(row.AvatarKey),
			WhatsappNumber: row.WhatsappNumber,
			ListingCounts:  row.ListingCounts,
		}
	}
	return &PublicDirectory{CompanyListingCounts: company, Agents: agents}, nil
}

// GetPublicProfile profil agen aktif atau kantor (slug "masterpro") untuk halaman /agen/{slug} (API.md §7.12).
func (s *service) GetPublicProfile(ctx context.Context, slug string) (*PublicProfile, error) {
	slug = strings.ToLower(strings.TrimSpace(slug))
	if slug == CompanySlug {
		counts, err := s.repo.CountPublicListings(ctx, nil)
		if err != nil {
			return nil, apperror.Internal(err)
		}
		return &PublicProfile{Kind: "company", Slug: CompanySlug, Name: "MasterPro", ListingCounts: counts}, nil
	}
	row, err := s.repo.GetPublicBySlug(ctx, slug)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, apperror.NotFound("Agen tidak ditemukan")
	}
	if err != nil {
		return nil, apperror.Internal(err)
	}
	counts, err := s.repo.CountPublicListings(ctx, &row.ID)
	if err != nil {
		return nil, apperror.Internal(err)
	}
	id, wa := row.ID, row.WhatsappNumber
	return &PublicProfile{
		Kind: "agent", ID: &id, Slug: row.Slug, Name: row.Name,
		PhotoURL: s.avatarURL(row.AvatarKey), WhatsappNumber: &wa, ListingCounts: counts,
	}, nil
}

// avatarURL URL publik foto profil; nil bila belum ada foto.
func (s *service) avatarURL(key *string) *string {
	if key == nil || *key == "" {
		return nil
	}
	url := storage.URL(s.mediaPublicURL, *key)
	return &url
}
