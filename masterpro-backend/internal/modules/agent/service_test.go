package agent

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
)

type mockRepo struct {
	createWithUserTxFn func(ctx context.Context, u *models.User, a *models.Agent, actorID uuid.UUID) error
	listFn             func(ctx context.Context, f ListFilter, p pagination.Params) ([]models.Agent, int64, error)
	getByIDFn          func(ctx context.Context, id uuid.UUID) (*models.Agent, error)
	getByUserIDFn      func(ctx context.Context, userID uuid.UUID) (*models.Agent, error)
	getListingCountsFn func(ctx context.Context, agentIDs []uuid.UUID) (map[uuid.UUID]AgentListingCounts, error)
	updateFn           func(ctx context.Context, a *models.Agent, u *models.User) error
	updateAvatarFn     func(ctx context.Context, userID uuid.UUID, avatarKey string) error
	listOptionsFn      func(ctx context.Context, query string, status string) ([]AgentOptionResponse, error)
	isEmailTakenFn     func(ctx context.Context, email string, excludeUserID *uuid.UUID) (bool, error)
	listPublicFn       func(ctx context.Context) ([]PublicAgentRow, error)
	publicAgents       map[string]PublicAgentRow
	publicCounts       map[uuid.UUID]PublicListingCounts
	companyCounts      PublicListingCounts
}

func (m *mockRepo) CreateWithUserTx(ctx context.Context, u *models.User, a *models.Agent, actorID uuid.UUID) error {
	a.AgentCode = "AG-0001"
	if m.createWithUserTxFn != nil {
		return m.createWithUserTxFn(ctx, u, a, actorID)
	}
	return nil
}

func (m *mockRepo) List(ctx context.Context, f ListFilter, p pagination.Params) ([]models.Agent, int64, error) {
	if m.listFn != nil {
		return m.listFn(ctx, f, p)
	}
	return nil, 0, nil
}

func (m *mockRepo) GetByID(ctx context.Context, id uuid.UUID) (*models.Agent, error) {
	if m.getByIDFn != nil {
		return m.getByIDFn(ctx, id)
	}
	return nil, nil
}

func (m *mockRepo) PreviewExit(context.Context, uuid.UUID, string) (ExitPreview, error) {
	return ExitPreview{}, nil
}

func (m *mockRepo) Exit(context.Context, uuid.UUID, uuid.UUID, exitInput) (*models.Agent, []string, error) {
	return nil, nil, nil
}

func (m *mockRepo) GetByUserID(ctx context.Context, userID uuid.UUID) (*models.Agent, error) {
	if m.getByUserIDFn != nil {
		return m.getByUserIDFn(ctx, userID)
	}
	return nil, nil
}

func (m *mockRepo) GetListingCounts(ctx context.Context, agentIDs []uuid.UUID) (map[uuid.UUID]AgentListingCounts, error) {
	if m.getListingCountsFn != nil {
		return m.getListingCountsFn(ctx, agentIDs)
	}
	return make(map[uuid.UUID]AgentListingCounts), nil
}

func (m *mockRepo) Update(ctx context.Context, a *models.Agent, u *models.User) error {
	if m.updateFn != nil {
		return m.updateFn(ctx, a, u)
	}
	return nil
}

func (m *mockRepo) UpdateAvatar(ctx context.Context, userID uuid.UUID, avatarKey string) error {
	if m.updateAvatarFn != nil {
		return m.updateAvatarFn(ctx, userID, avatarKey)
	}
	return nil
}

func (m *mockRepo) ListOptions(ctx context.Context, query string, status string) ([]AgentOptionResponse, error) {
	if m.listOptionsFn != nil {
		return m.listOptionsFn(ctx, query, status)
	}
	return nil, nil
}

func (m *mockRepo) IsEmailTaken(ctx context.Context, email string, excludeUserID *uuid.UUID) (bool, error) {
	if m.isEmailTakenFn != nil {
		return m.isEmailTakenFn(ctx, email, excludeUserID)
	}
	return false, nil
}

func (m *mockRepo) ListPublic(ctx context.Context) ([]PublicAgentRow, error) {
	if m.listPublicFn != nil {
		return m.listPublicFn(ctx)
	}
	return nil, nil
}

func (m *mockRepo) GetPublicBySlug(_ context.Context, slug string) (*PublicAgentRow, error) {
	row, ok := m.publicAgents[slug]
	if !ok {
		return nil, gorm.ErrRecordNotFound
	}
	return &row, nil
}

func (m *mockRepo) CountPublicListings(_ context.Context, agentID *uuid.UUID) (PublicListingCounts, error) {
	if agentID == nil {
		return m.companyCounts, nil
	}
	return m.publicCounts[*agentID], nil
}

func TestAgentService_GetPublicProfile(t *testing.T) {
	agentID := uuid.New()
	key := "avatars/deny.webp"
	repo := &mockRepo{
		publicAgents:  map[string]PublicAgentRow{"deny": {ID: agentID, Slug: "deny", Name: "Deny", AvatarKey: &key, WhatsappNumber: "6281200003333"}},
		publicCounts:  map[uuid.UUID]PublicListingCounts{agentID: {Total: 3, Sale: 2, Rent: 1}},
		companyCounts: PublicListingCounts{Total: 1, Sale: 1},
	}
	svc := NewService(repo, nil, "/media", nil)
	ctx := context.Background()

	p, err := svc.GetPublicProfile(ctx, " Deny ")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if p.Kind != "agent" || p.ID == nil || *p.ID != agentID || p.Name != "Deny" || p.ListingCounts.Total != 3 || p.ListingCounts.Rent != 1 {
		t.Errorf("profil agen salah: %+v", p)
	}
	if p.PhotoURL == nil || *p.PhotoURL != "/media/avatars/deny.webp" || p.WhatsappNumber == nil || *p.WhatsappNumber != "6281200003333" {
		t.Errorf("foto/WhatsApp agen salah: %+v", p)
	}

	c, err := svc.GetPublicProfile(ctx, CompanySlug)
	if err != nil {
		t.Fatalf("profil kantor: %v", err)
	}
	if c.Kind != "company" || c.ID != nil || c.WhatsappNumber != nil || c.PhotoURL != nil || c.ListingCounts.Total != 1 {
		t.Errorf("profil kantor salah: %+v", c)
	}

	_, err = svc.GetPublicProfile(ctx, "tidak-ada")
	var appErr *apperror.Error
	if !errors.As(err, &appErr) || appErr.Status != http.StatusNotFound {
		t.Errorf("slug tak dikenal seharusnya 404: %v", err)
	}
}

func TestAgentService_ListPublic_DirectoryWithoutPrivateData(t *testing.T) {
	withPhoto, noPhoto := uuid.New(), uuid.New()
	key, empty := "avatars/siti.webp", ""
	repo := &mockRepo{
		listPublicFn: func(context.Context) ([]PublicAgentRow, error) {
			return []PublicAgentRow{
				{ID: withPhoto, Name: "Siti Rahma", AvatarKey: &key, WhatsappNumber: "6281200001111", ListingCounts: PublicListingCounts{Total: 4, Sale: 3, Rent: 1}},
				{ID: noPhoto, Name: "Budi", AvatarKey: &empty, WhatsappNumber: "6281200002222"},
			}, nil
		},
		companyCounts: PublicListingCounts{Total: 3, Sale: 1, Rent: 2},
	}
	svc := NewService(repo, nil, "/media", nil)

	dir, err := svc.ListPublic(context.Background())
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if dir.CompanyListingCounts != repo.companyCounts || len(dir.Agents) != 2 {
		t.Fatalf("direktori tidak lengkap: %+v", dir)
	}
	first := dir.Agents[0]
	if first.ID != withPhoto || first.ListingCounts != (PublicListingCounts{Total: 4, Sale: 3, Rent: 1}) || first.WhatsappNumber != "6281200001111" {
		t.Errorf("urutan/isi agen pertama salah: %+v", first)
	}
	if first.PhotoURL == nil || *first.PhotoURL != "/media/avatars/siti.webp" {
		t.Errorf("photo_url: %v", first.PhotoURL)
	}
	if dir.Agents[1].PhotoURL != nil {
		t.Errorf("agen tanpa foto seharusnya photo_url null, dapat %v", *dir.Agents[1].PhotoURL)
	}

	// Kosong tetap array (bukan null) agar website tidak perlu menangani null.
	repo.listPublicFn = func(context.Context) ([]PublicAgentRow, error) { return nil, nil }
	dir, err = svc.ListPublic(context.Background())
	if err != nil || dir.Agents == nil || len(dir.Agents) != 0 {
		t.Errorf("direktori kosong: %+v, %v", dir, err)
	}
}

func TestAgentService_Create_Success(t *testing.T) {
	actorID := uuid.New()
	leaderID := uuid.New()
	leaderIDString := leaderID.String()
	repo := &mockRepo{
		isEmailTakenFn: func(ctx context.Context, email string, excludeUserID *uuid.UUID) (bool, error) {
			return false, nil
		},
		createWithUserTxFn: func(ctx context.Context, u *models.User, a *models.Agent, changedBy uuid.UUID) error {
			if a.LeaderID == nil || *a.LeaderID != leaderID || a.JoinMethod != models.JoinSponsoring || changedBy != actorID {
				t.Fatal("expected selected sponsor and admin identity to reach repository")
			}
			a.Leader = &models.Agent{ID: leaderID, AgentCode: "AG-0002", User: &models.User{Name: "Siti Rahma"}}
			return nil
		},
	}
	svc := NewService(repo, nil, "http://media.localhost", nil)

	req := CreateAgentRequest{
		Name:           "Hendra Wijaya",
		Email:          "hendra.wijaya@masterpro.co.id",
		Password:       "MasterPro2026!",
		WhatsappNumber: "081270008899",
		JoinMethod:     models.JoinSponsoring,
		LeaderID:       &leaderIDString,
		Confirm:        true,
	}

	res, err := svc.Create(context.Background(), actorID, req)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if res.User.Name != "Hendra Wijaya" {
		t.Errorf("expected Hendra Wijaya, got %s", res.User.Name)
	}
	if res.WhatsappNumber != "6281270008899" {
		t.Errorf("expected 6281270008899, got %s", res.WhatsappNumber)
	}
	if res.AgentCode != "AG-0001" {
		t.Errorf("expected AG-0001, got %s", res.AgentCode)
	}
	if res.JoinMethod != models.JoinSponsoring || res.Leader == nil || res.Leader.Name != "Siti Rahma" {
		t.Errorf("expected sponsor in response, got %+v", res.Leader)
	}
}

func TestAgentService_Create_RequiresConfirmation(t *testing.T) {
	svc := NewService(nil, nil, "", nil)
	_, err := svc.Create(context.Background(), uuid.New(), CreateAgentRequest{JoinMethod: models.JoinGenerasiPertama})
	if !apperror.Is(err, apperror.CodeConfirmationRequired) {
		t.Fatalf("expected confirmation error, got %v", err)
	}
}

func TestAgentService_Create_DuplicateEmail(t *testing.T) {
	repo := &mockRepo{
		isEmailTakenFn: func(ctx context.Context, email string, excludeUserID *uuid.UUID) (bool, error) {
			return true, nil
		},
	}
	svc := NewService(repo, nil, "http://media.localhost", nil)

	req := CreateAgentRequest{
		Name:           "Budi Santoso",
		Email:          "budi@masterpro.co.id",
		Password:       "MasterPro2026!",
		WhatsappNumber: "081270008899",
		JoinMethod:     models.JoinGenerasiPertama,
		Confirm:        true,
	}

	res, err := svc.Create(context.Background(), uuid.New(), req)
	if err == nil {
		t.Fatal("expected error for duplicate email, got nil")
	}
	if res != nil {
		t.Errorf("expected nil result, got %v", res)
	}
	if !strings.Contains(err.Error(), "sudah digunakan") {
		t.Errorf("expected error message to contain 'sudah digunakan', got %s", err.Error())
	}
}

func TestAgentService_Create_InvalidWhatsApp(t *testing.T) {
	repo := &mockRepo{
		isEmailTakenFn: func(ctx context.Context, email string, excludeUserID *uuid.UUID) (bool, error) {
			return false, nil
		},
	}
	svc := NewService(repo, nil, "http://media.localhost", nil)

	req := CreateAgentRequest{
		Name:           "Budi Santoso",
		Email:          "budi@masterpro.co.id",
		Password:       "MasterPro2026!",
		WhatsappNumber: "1234", // Kurang digit
		JoinMethod:     models.JoinGenerasiPertama,
		Confirm:        true,
	}

	res, err := svc.Create(context.Background(), uuid.New(), req)
	if err == nil {
		t.Fatal("expected validation error for invalid whatsapp, got nil")
	}
	if res != nil {
		t.Errorf("expected nil result, got %v", res)
	}
}

func TestAgentService_GetByID_Success(t *testing.T) {
	agentID := uuid.New()
	userID := uuid.New()
	now := time.Now().UTC()

	mockAgent := &models.Agent{
		ID:             agentID,
		UserID:         userID,
		AgentCode:      "AG-0007",
		WhatsappNumber: "6281234567890",
		CreatedAt:      now,
		UpdatedAt:      now,
		User: &models.User{
			ID:     userID,
			Name:   "Budi Santoso",
			Email:  "budi@masterpro.co.id",
			Status: models.UserActive,
		},
	}

	repo := &mockRepo{
		getByIDFn: func(ctx context.Context, id uuid.UUID) (*models.Agent, error) {
			return mockAgent, nil
		},
		getListingCountsFn: func(ctx context.Context, agentIDs []uuid.UUID) (map[uuid.UUID]AgentListingCounts, error) {
			return map[uuid.UUID]AgentListingCounts{
				agentID: {Total: 10, Active: 8, Draft: 2},
			}, nil
		},
	}
	svc := NewService(repo, nil, "http://media.localhost", nil)

	res, err := svc.GetByID(context.Background(), agentID)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if res.AgentCode != "AG-0007" {
		t.Errorf("expected AG-0007, got %s", res.AgentCode)
	}
	if res.ListingCounts.Total != 10 {
		t.Errorf("expected 10 total listings, got %d", res.ListingCounts.Total)
	}
}
