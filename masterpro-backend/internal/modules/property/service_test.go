package property

import (
	"context"
	"errors"
	"net/http"
	"slices"
	"testing"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/audit"
	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
)

type mockRepo struct {
	properties map[uuid.UUID]*models.Property
	agentMap   map[uuid.UUID]uuid.UUID // userID -> agentID
	types      map[int16]*models.PropertyType
	audits     []string
}

func newMockRepo() *mockRepo {
	return &mockRepo{
		properties: make(map[uuid.UUID]*models.Property),
		agentMap:   make(map[uuid.UUID]uuid.UUID),
		types: map[int16]*models.PropertyType{
			1: {ID: 1, Slug: "rumah", NameID: "Rumah", NameEN: "House", AllowSale: true, AllowRent: true},
			2: {ID: 2, Slug: "apartemen", NameID: "Apartemen", NameEN: "Apartment", AllowSale: true, AllowRent: true},
			3: {ID: 3, Slug: "tanah", NameID: "Tanah", NameEN: "Land", AllowSale: true, AllowRent: false},
		},
	}
}

func (m *mockRepo) ListPublic(_ context.Context, _ PublicListQuery, _ pagination.Params) ([]Card, int64, error) {
	return nil, 0, nil
}
func (m *mockRepo) GetPublicBySlug(_ context.Context, _ string) (*Detail, error) {
	return nil, nil
}
func (m *mockRepo) ListSimilar(_ context.Context, _ string, _ int) ([]Card, error) {
	return nil, nil
}
func (m *mockRepo) IncrementPublicCounter(_ context.Context, slug string, eventType string) error {
	for _, p := range m.properties {
		if p.Slug == slug && p.PublishedAt != nil && p.Visibility == models.VisibilityPublic && !p.DeletedAt.Valid {
			if eventType == "whatsapp_click" {
				p.WhatsappClickCount++
			} else {
				p.ViewCount++
			}
			return nil
		}
	}
	return gorm.ErrRecordNotFound
}

func (m *mockRepo) GetAgentIDByUserID(_ context.Context, userID uuid.UUID) (*uuid.UUID, error) {
	if aid, ok := m.agentMap[userID]; ok {
		return &aid, nil
	}
	return nil, nil
}

func (m *mockRepo) GetListingAgentStatus(_ context.Context, _ uuid.UUID) (models.AgentStatus, error) {
	return models.AgentActive, nil
}

func (m *mockRepo) ListDashboard(_ context.Context, agentID *uuid.UUID, q DashboardListQuery, _ pagination.Params) ([]DashboardPropertyItem, int64, error) {
	var items []DashboardPropertyItem
	for _, p := range m.properties {
		if agentID != nil {
			owned := sameListingAgent(p.ListingAgentID, agentID)
			if q.Scope == "others" && (owned || p.PublishedAt == nil || p.ListingAgentID == nil) ||
				q.Scope != "others" && !owned {
				continue
			}
		}
		items = append(items, DashboardPropertyItem{
			ID:     p.ID.String(),
			Title:  p.Title,
			Status: p.Status,
		})
	}
	return items, int64(len(items)), nil
}

func (m *mockRepo) GetByID(_ context.Context, id uuid.UUID, agentID *uuid.UUID) (*models.Property, error) {
	p, ok := m.properties[id]
	if !ok || (p.DeletedAt.Valid) {
		return nil, gorm.ErrRecordNotFound
	}
	if agentID != nil && !sameListingAgent(p.ListingAgentID, agentID) {
		return nil, gorm.ErrRecordNotFound
	}
	return p, nil
}

func (m *mockRepo) GetReadableByID(ctx context.Context, id uuid.UUID, agentID *uuid.UUID) (*models.Property, error) {
	p, err := m.GetByID(ctx, id, nil)
	if err != nil {
		return nil, err
	}
	if agentID != nil && !sameListingAgent(p.ListingAgentID, agentID) &&
		(p.ListingAgentID == nil || p.PublishedAt == nil) {
		return nil, gorm.ErrRecordNotFound
	}
	return p, nil
}

func (m *mockRepo) GetSaleSummary(_ context.Context, _ uuid.UUID) (*SaleSummary, error) {
	return nil, nil
}

func (m *mockRepo) Create(_ context.Context, prop *models.Property, _ []int16) error {
	m.properties[prop.ID] = prop
	return nil
}

func (m *mockRepo) Update(_ context.Context, prop *models.Property, _ *[]int16, _ *uuid.UUID, _ []string) error {
	m.properties[prop.ID] = prop
	return nil
}

func (m *mockRepo) Mutate(_ context.Context, id uuid.UUID, agentID *uuid.UUID, _ uuid.UUID, fn func(p *models.Property) (*Change, error)) error {
	p, ok := m.properties[id]
	if !ok || (agentID != nil && !sameListingAgent(p.ListingAgentID, agentID)) {
		return gorm.ErrRecordNotFound
	}
	change, err := fn(p)
	if err != nil || change == nil {
		return err
	}
	for key, value := range change.Updates {
		switch key {
		case "published_at":
			now := value.(time.Time)
			p.PublishedAt = &now
		case "visibility":
			p.Visibility = value.(models.Visibility)
		case "availability":
			p.Availability = value.(models.Availability)
		case "commission_gross_bps":
			p.CommissionGrossBps = int32(value.(int64))
		case "commission_listing_side_bps":
			p.CommissionListingSideBps = int32(value.(int64))
		case "commission_agent_bps":
			p.CommissionAgentBps = int32(value.(int64))
		case "private_fields":
			p.PrivateFields = value.(models.StringList)
		}
	}
	m.audits = append(m.audits, change.Action)
	return nil
}

func (m *mockRepo) RecordAudit(_ context.Context, e audit.Entry) {
	m.audits = append(m.audits, e.Action)
}

func (m *mockRepo) SoftDelete(_ context.Context, id uuid.UUID, _ uuid.UUID) error {
	if p, ok := m.properties[id]; ok {
		p.DeletedAt = gorm.DeletedAt{Time: time.Now().UTC(), Valid: true}
		return nil
	}
	return gorm.ErrRecordNotFound
}

func (m *mockRepo) AddImages(_ context.Context, propertyID uuid.UUID, images []models.PropertyImage, _ *uuid.UUID) error {
	if p, ok := m.properties[propertyID]; ok {
		p.Images = append(p.Images, images...)
		return nil
	}
	return gorm.ErrRecordNotFound
}

func (m *mockRepo) ReorderImages(_ context.Context, _ uuid.UUID, _ []uuid.UUID, _ uuid.UUID, _ *uuid.UUID) error {
	return nil
}

func (m *mockRepo) DeleteImage(_ context.Context, _ uuid.UUID, _ uuid.UUID, _ *uuid.UUID) (string, error) {
	return "test-key", nil
}

func (m *mockRepo) CountImages(_ context.Context, propertyID uuid.UUID) (int64, error) {
	if p, ok := m.properties[propertyID]; ok {
		return int64(len(p.Images)), nil
	}
	return 0, nil
}

func (m *mockRepo) GetPropertyType(_ context.Context, id int16) (*models.PropertyType, error) {
	if pt, ok := m.types[id]; ok {
		return pt, nil
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockRepo) CheckCityInProvince(_ context.Context, _ int32, _ int16) (bool, error) {
	return true, nil
}

func completeDraft(id, agentID uuid.UUID) *models.Property {
	addr, district := "Jl. Sudirman No 1", "Batam Kota"
	shm := models.CertSHM
	land, building := 120.0, 100.0
	return &models.Property{
		ID: id, ListingAgentID: &agentID, Title: "Rumah Keren Batam", Price: 1_000_000_000,
		Description: "Rumah contoh yang sangat luas dan nyaman di Batam Centre.",
		ListingType: models.ListingSale, Visibility: models.VisibilityHidden, Availability: models.AvailabilityOpen,
		Address: &addr, District: &district, Certificate: &shm, LandArea: &land, BuildingArea: &building,
		PropertyType: &models.PropertyType{ID: 1, Slug: "rumah"},
		Images:       []models.PropertyImage{{ID: uuid.New(), PropertyID: id, ObjectKey: "img1.webp", IsCover: true}},
	}
}

func asAppError(t *testing.T, err error) *apperror.Error {
	t.Helper()
	var appErr *apperror.Error
	if !errors.As(err, &appErr) {
		t.Fatalf("expected apperror.Error, got %T (%v)", err, err)
	}
	return appErr
}

func TestPublish_ValidationAndIrreversible(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")
	admin := middleware.Principal{UserID: uuid.New(), Role: models.RoleAdmin}

	id := uuid.New()
	draft := completeDraft(id, uuid.New())
	draft.Images = nil // belum ada foto
	repo.properties[id] = draft

	_, err := svc.Publish(context.Background(), admin, id)
	appErr := asAppError(t, err)
	if appErr.Status != http.StatusUnprocessableEntity || appErr.Code != "PUBLISH_REQUIREMENTS_NOT_MET" {
		t.Fatalf("unexpected error: %s (%d)", appErr.Code, appErr.Status)
	}

	draft.Images = []models.PropertyImage{{ID: uuid.New(), PropertyID: id, ObjectKey: "img1.webp", IsCover: true}}
	detail, err := svc.Publish(context.Background(), admin, id)
	if err != nil {
		t.Fatalf("publish listing valid gagal: %v", err)
	}
	if !detail.Published || detail.Visibility != models.VisibilityPublic {
		t.Errorf("setelah publish ingin published+public, dapat published=%v visibility=%s", detail.Published, detail.Visibility)
	}

	// Publish tidak bisa diulang (satu arah).
	_, err = svc.Publish(context.Background(), admin, id)
	if appErr := asAppError(t, err); appErr.Code != "ALREADY_PUBLISHED" || appErr.Status != http.StatusConflict {
		t.Errorf("publish ulang: %s (%d)", appErr.Code, appErr.Status)
	}
}

func TestListPublic_AgentFilterValidation(t *testing.T) {
	svc := NewService(newMockRepo(), nil, nil, "https://media.test", "https://masterpro.test")
	p := pagination.Params{Page: 1, PerPage: 12}

	for _, agent := range []string{"", AgentFilterCompany, uuid.NewString()} {
		if _, _, err := svc.ListPublic(context.Background(), PublicListQuery{Agent: agent}, p); err != nil {
			t.Errorf("agent=%q seharusnya valid: %v", agent, err)
		}
	}
	for _, agent := range []string{"AG-0001", "semua", "company "} {
		_, _, err := svc.ListPublic(context.Background(), PublicListQuery{Agent: agent}, p)
		if appErr := asAppError(t, err); appErr.Code != "VALIDATION_ERROR" || appErr.Details[0].Field != "agent" {
			t.Errorf("agent=%q seharusnya ditolak: %s %+v", agent, appErr.Code, appErr.Details)
		}
	}
}

func TestPublish_LandAreaRuleFollowsApartmentForSoho(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")
	admin := middleware.Principal{UserID: uuid.New(), Role: models.RoleAdmin}

	// Rumah tanpa luas tanah tetap ditolak.
	rumahID := uuid.New()
	rumah := completeDraft(rumahID, uuid.New())
	rumah.LandArea = nil
	repo.properties[rumahID] = rumah
	_, err := svc.Publish(context.Background(), admin, rumahID)
	appErr := asAppError(t, err)
	if appErr.Code != "PUBLISH_REQUIREMENTS_NOT_MET" || len(appErr.Details) != 1 || appErr.Details[0].Field != "land_area" {
		t.Fatalf("rumah tanpa luas tanah: %s %+v", appErr.Code, appErr.Details)
	}

	// Soho memakai aturan apartemen (PRD §7.1): luas tanah tidak wajib, luas bangunan tetap wajib.
	sohoID := uuid.New()
	soho := completeDraft(sohoID, uuid.New())
	soho.PropertyType = &models.PropertyType{ID: 6, Slug: "soho"}
	soho.LandArea = nil
	repo.properties[sohoID] = soho
	if _, err := svc.Publish(context.Background(), admin, sohoID); err != nil {
		t.Fatalf("soho tanpa luas tanah seharusnya bisa publish: %v", err)
	}

	sohoNoLB := uuid.New()
	noLB := completeDraft(sohoNoLB, uuid.New())
	noLB.PropertyType = &models.PropertyType{ID: 6, Slug: "soho"}
	noLB.LandArea, noLB.BuildingArea = nil, nil
	repo.properties[sohoNoLB] = noLB
	_, err = svc.Publish(context.Background(), admin, sohoNoLB)
	appErr = asAppError(t, err)
	if len(appErr.Details) != 1 || appErr.Details[0].Field != "building_area" {
		t.Errorf("soho tanpa luas bangunan: %+v", appErr.Details)
	}
}

func TestAvailability_InactiveIsFinal(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")
	admin := middleware.Principal{UserID: uuid.New(), Role: models.RoleAdmin}
	ctx := context.Background()

	id := uuid.New()
	repo.properties[id] = completeDraft(id, uuid.New())
	if _, err := svc.Publish(ctx, admin, id); err != nil {
		t.Fatal(err)
	}

	// Nonaktif butuh konfirmasi dan otomatis menyembunyikan.
	if _, err := svc.SetAvailability(ctx, admin, id, AvailabilityRequest{Availability: models.AvailabilityInactive}); asAppError(t, err).Code != "CONFIRMATION_REQUIRED" {
		t.Fatalf("konfirmasi seharusnya wajib: %v", err)
	}
	d, err := svc.SetAvailability(ctx, admin, id, AvailabilityRequest{Availability: models.AvailabilityInactive, Confirm: true})
	if err != nil {
		t.Fatal(err)
	}
	if d.Availability != models.AvailabilityInactive || d.Visibility != models.VisibilityHidden {
		t.Fatalf("nonaktif seharusnya hidden: %s/%s", d.Availability, d.Visibility)
	}

	// Terkunci: edit dan penayangan ditolak.
	title := "Judul Baru Rumah"
	_, err = svc.Update(ctx, admin, id, UpdatePropertyRequest{Title: &title})
	if appErr := asAppError(t, err); appErr.Code != "PROPERTY_LOCKED" {
		t.Errorf("edit saat nonaktif: %s", appErr.Code)
	}
	_, err = svc.SetVisibility(ctx, admin, id, VisibilityRequest{Visibility: models.VisibilityPublic})
	if appErr := asAppError(t, err); appErr.Code != "PROPERTY_LOCKED" {
		t.Errorf("tayang saat nonaktif: %s", appErr.Code)
	}

	// Nonaktif final (keputusan PM 24 Des 2026): tidak bisa dibuka kembali, termasuk oleh admin.
	for _, to := range []models.Availability{models.AvailabilityOpen, models.AvailabilityRented, models.AvailabilityInactive} {
		_, err = svc.SetAvailability(ctx, admin, id, AvailabilityRequest{Availability: to, Confirm: true})
		if appErr := asAppError(t, err); appErr.Code != "INVALID_STATUS_TRANSITION" || appErr.Status != http.StatusConflict {
			t.Errorf("nonaktif -> %s: %s (%d)", to, appErr.Code, appErr.Status)
		}
	}
	if got := repo.properties[id]; got.Availability != models.AvailabilityInactive || got.Visibility != models.VisibilityHidden {
		t.Errorf("listing nonaktif seharusnya tidak berubah: %s/%s", got.Availability, got.Visibility)
	}
}

func TestAvailability_Rules(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")
	admin := middleware.Principal{UserID: uuid.New(), Role: models.RoleAdmin}
	ctx := context.Background()

	// Draf tidak bisa mengubah status.
	draftID := uuid.New()
	repo.properties[draftID] = completeDraft(draftID, uuid.New())
	_, err := svc.SetAvailability(ctx, admin, draftID, AvailabilityRequest{Availability: models.AvailabilityInactive, Confirm: true})
	if appErr := asAppError(t, err); appErr.Code != "NOT_PUBLISHED" {
		t.Errorf("draf: %s", appErr.Code)
	}

	// Properti jual tidak bisa Tersewa; Terjual hanya lewat Tandai terjual.
	saleID := uuid.New()
	sale := completeDraft(saleID, uuid.New())
	now := time.Now()
	sale.PublishedAt, sale.Visibility = &now, models.VisibilityPublic
	repo.properties[saleID] = sale
	_, err = svc.SetAvailability(ctx, admin, saleID, AvailabilityRequest{Availability: models.AvailabilityRented, Confirm: true})
	if appErr := asAppError(t, err); appErr.Code != "INVALID_LISTING_TYPE_STATUS" || appErr.Status != http.StatusUnprocessableEntity {
		t.Errorf("tersewa pada listing jual: %s (%d)", appErr.Code, appErr.Status)
	}
	_, err = svc.SetAvailability(ctx, admin, saleID, AvailabilityRequest{Availability: models.AvailabilitySold, Confirm: true})
	if appErr := asAppError(t, err); appErr.Code != "SALE_STATUS_NOT_ALLOWED" {
		t.Errorf("terjual: %s", appErr.Code)
	}

	// Properti sewa: open -> rented (tetap tayang) -> open.
	rentID := uuid.New()
	rent := completeDraft(rentID, uuid.New())
	rent.ListingType = models.ListingRent
	rent.PublishedAt, rent.Visibility = &now, models.VisibilityPublic
	repo.properties[rentID] = rent
	d, err := svc.SetAvailability(ctx, admin, rentID, AvailabilityRequest{Availability: models.AvailabilityRented, Confirm: true})
	if err != nil {
		t.Fatal(err)
	}
	if d.Availability != models.AvailabilityRented || d.Visibility != models.VisibilityPublic {
		t.Errorf("tersewa tetap tayang: %s/%s", d.Availability, d.Visibility)
	}
	// Masa sewa berakhir: Tersewa -> Terbuka tetap diizinkan.
	if d, err = svc.SetAvailability(ctx, admin, rentID, AvailabilityRequest{Availability: models.AvailabilityOpen, Confirm: true}); err != nil {
		t.Fatalf("tersewa -> terbuka: %v", err)
	}
	if d.Availability != models.AvailabilityOpen || d.Visibility != models.VisibilityPublic {
		t.Errorf("setelah sewa berakhir: %s/%s", d.Availability, d.Visibility)
	}

	// Terjual final.
	soldID := uuid.New()
	soldProp := completeDraft(soldID, uuid.New())
	soldProp.PublishedAt, soldProp.Availability = &now, models.AvailabilitySold
	repo.properties[soldID] = soldProp
	_, err = svc.SetAvailability(ctx, admin, soldID, AvailabilityRequest{Availability: models.AvailabilityOpen, Confirm: true})
	if appErr := asAppError(t, err); appErr.Code != "PROPERTY_HAS_SALE" || appErr.Status != http.StatusConflict {
		t.Errorf("terjual final: %s (%d)", appErr.Code, appErr.Status)
	}
}

func TestCommissionScheme_AdminOnlyValidatedAndLocked(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")
	admin := middleware.Principal{UserID: uuid.New(), Role: models.RoleAdmin}
	userID, agentID := uuid.New(), uuid.New()
	repo.agentMap[userID] = agentID
	agent := middleware.Principal{UserID: userID, Role: models.RoleAgent}
	ctx := context.Background()

	id := uuid.New()
	p := completeDraft(id, agentID)
	p.CommissionGrossBps, p.CommissionListingSideBps, p.CommissionAgentBps = 300, 2500, 8000
	repo.properties[id] = p

	req := CommissionSchemeRequest{GrossBps: 250, ListingSideBps: 3000, AgentBps: 7500}
	if _, err := svc.UpdateCommissionScheme(ctx, agent, id, req); asAppError(t, err).Status != http.StatusForbidden {
		t.Errorf("agen tidak boleh mengubah skema komisi: %v", err)
	}
	scheme, err := svc.UpdateCommissionScheme(ctx, admin, id, req)
	if err != nil {
		t.Fatal(err)
	}
	if scheme.GrossBps != 250 || scheme.ListingSideBps != 3000 || scheme.AgentBps != 7500 {
		t.Errorf("skema tidak tersimpan: %+v", scheme)
	}
	if _, err := svc.UpdateCommissionScheme(ctx, admin, id, CommissionSchemeRequest{GrossBps: 0, AgentBps: 8000}); err == nil {
		t.Error("gross 0 seharusnya ditolak")
	}
	p.Availability = models.AvailabilityInactive
	if _, err := svc.UpdateCommissionScheme(ctx, admin, id, req); asAppError(t, err).Code != "PROPERTY_LOCKED" {
		t.Errorf("skema terkunci saat nonaktif: %v", err)
	}
}

func TestFieldPrivacy_ValidationAndPublicFilter(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")
	admin := middleware.Principal{UserID: uuid.New(), Role: models.RoleAdmin}
	id := uuid.New()
	repo.properties[id] = completeDraft(id, uuid.New())

	if _, err := svc.UpdateFieldPrivacy(context.Background(), admin, id, FieldPrivacyRequest{PrivateFields: []string{"owner_phone"}}); asAppError(t, err).Code != "VALIDATION_ERROR" {
		t.Errorf("kunci tak dikenal seharusnya ditolak: %v", err)
	}
	d, err := svc.UpdateFieldPrivacy(context.Background(), admin, id, FieldPrivacyRequest{PrivateFields: []string{"latitude", "latitude", "address"}})
	if err != nil {
		t.Fatal(err)
	}
	if len(d.PrivateFields) != 2 {
		t.Errorf("duplikat harus dibuang: %v", d.PrivateFields)
	}

	// Penyaringan DTO publik.
	lat, lng, addr := -1.1, 104.0, "Jl. Rahasia"
	bank := "BCA"
	detail := &Detail{Latitude: &lat, Longitude: &lng, Address: &addr, Developer: &DeveloperInfo{BookingFeeText: &bank, KprBanks: []string{"BCA"}, ClusterFacilities: []string{}}}
	applyPrivacy(detail, []string{"latitude", "longitude", "address", "booking_fee_text", "kpr_banks"})
	if detail.Latitude != nil || detail.Longitude != nil || detail.Address != nil {
		t.Error("peta dan alamat privat harus hilang dari DTO publik")
	}
	if detail.Developer != nil {
		t.Errorf("developer tanpa field publik harus nil: %+v", detail.Developer)
	}
}

func TestUpdate_CustomFacilities(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")
	admin := middleware.Principal{UserID: uuid.New(), Role: models.RoleAdmin}
	ctx := context.Background()
	id := uuid.New()
	repo.properties[id] = completeDraft(id, uuid.New())

	// Dirapikan: spasi dipangkas, kosong dibuang, duplikat (beda huruf besar/kecil) dibuang.
	in := []string{"  Rooftop ", "", "Smart Lock", "rooftop"}
	d, err := svc.Update(ctx, admin, id, UpdatePropertyRequest{CustomFacilities: &in})
	if err != nil {
		t.Fatal(err)
	}
	if want := []string{"Rooftop", "Smart Lock"}; !slices.Equal(d.CustomFacilities, want) {
		t.Fatalf("custom_facilities = %v, want %v", d.CustomFacilities, want)
	}

	// Tanpa field: nilai lama tetap. Daftar kosong: semua dihapus.
	title := "Rumah Keren Batam Centre"
	if d, err = svc.Update(ctx, admin, id, UpdatePropertyRequest{Title: &title}); err != nil || len(d.CustomFacilities) != 2 {
		t.Fatalf("custom_facilities seharusnya tetap: %v, err %v", d.CustomFacilities, err)
	}
	empty := []string{}
	if d, err = svc.Update(ctx, admin, id, UpdatePropertyRequest{CustomFacilities: &empty}); err != nil || len(d.CustomFacilities) != 0 {
		t.Fatalf("custom_facilities seharusnya kosong: %v, err %v", d.CustomFacilities, err)
	}

	// Fasilitas privat ikut menyembunyikan fasilitas tambahan di DTO publik.
	detail := &Detail{Facilities: []DetailFacility{{ID: 1}}, CustomFacilities: []string{"Rooftop"}}
	applyPrivacy(detail, []string{"facilities"})
	if len(detail.Facilities) != 0 || len(detail.CustomFacilities) != 0 {
		t.Errorf("fasilitas privat harus hilang: %+v / %v", detail.Facilities, detail.CustomFacilities)
	}
}

func TestCreateDraft_Defaults(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")
	admin := middleware.Principal{UserID: uuid.New(), Role: models.RoleAdmin}
	d, err := svc.CreateDraft(context.Background(), admin, DraftRequest{})
	if err != nil {
		t.Fatal(err)
	}
	if d.Published || d.Visibility != models.VisibilityHidden || d.Availability != models.AvailabilityOpen {
		t.Errorf("draf: published=%v visibility=%s availability=%s", d.Published, d.Visibility, d.Availability)
	}
	if d.CommissionScheme == nil || d.CommissionScheme.GrossBps != 300 {
		t.Errorf("skema bawaan 300 bps, dapat %+v", d.CommissionScheme)
	}
	for _, key := range []string{"latitude", "longitude"} {
		found := false
		for _, f := range d.PrivateFields {
			found = found || f == key
		}
		if !found {
			t.Errorf("%s seharusnya privat secara default", key)
		}
	}
}

func TestCreate_TypeRestrictions(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")

	adminPrincipal := middleware.Principal{
		UserID: uuid.New(),
		Role:   models.RoleAdmin,
	}

	agentIDStr := uuid.New().String()

	// Type 3 = Tanah, AllowRent: false
	req := CreatePropertyRequest{
		AgentID:        &agentIDStr,
		ListingType:    models.ListingRent,
		MarketType:     models.MarketSecondary,
		PropertyTypeID: 3, // Tanah
		Title:          "Tanah Disewakan Dekat Pantai",
		Price:          50000000,
		ProvinceID:     21,
		CityID:         2171,
	}

	_, err := svc.Create(context.Background(), adminPrincipal, req)
	if err == nil {
		t.Fatal("expected error renting land, got nil")
	}

	var appErr *apperror.Error
	if !errors.As(err, &appErr) {
		t.Fatalf("expected apperror.Error, got %T", err)
	}
	if appErr.Code != "TYPE_NOT_ALLOWED_FOR_LISTING" {
		t.Errorf("unexpected error code: %s", appErr.Code)
	}
}

func TestCreate_FloorLevelFollowsApartmentRules(t *testing.T) {
	repo := newMockRepo()
	repo.types[4] = &models.PropertyType{ID: 4, Slug: "soho", NameID: "SOHO", AllowSale: true, AllowRent: true}
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")

	agentUserID, agentID := uuid.New(), uuid.New()
	repo.agentMap[agentUserID] = agentID
	principal := middleware.Principal{UserID: agentUserID, Role: models.RoleAgent}

	level := int16(15)
	newReq := func(typeID int16) CreatePropertyRequest {
		return CreatePropertyRequest{
			ListingType: models.ListingSale, MarketType: models.MarketSecondary, PropertyTypeID: typeID,
			Title: "Unit Lantai Lima Belas", Price: 900_000_000, ProvinceID: 21, CityID: 2171, FloorLevel: &level,
		}
	}

	for _, typeID := range []int16{2, 4} {
		detail, err := svc.Create(context.Background(), principal, newReq(typeID))
		if err != nil {
			t.Fatalf("type %d: floor_level harus diterima, got %v", typeID, err)
		}
		if detail.FloorLevel == nil || *detail.FloorLevel != level {
			t.Errorf("type %d: floor_level = %v, want %d", typeID, detail.FloorLevel, level)
		}
	}

	_, err := svc.Create(context.Background(), principal, newReq(1))
	var appErr *apperror.Error
	if !errors.As(err, &appErr) || appErr.Code != "not_allowed_for_type" {
		t.Fatalf("rumah dengan floor_level harus ditolak not_allowed_for_type, got %v", err)
	}
}

func TestRoleScoping_AgentIsolation(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")

	agent1UserID := uuid.New()
	agent1ID := uuid.New()
	repo.agentMap[agent1UserID] = agent1ID

	agent2UserID := uuid.New()
	agent2ID := uuid.New()
	repo.agentMap[agent2UserID] = agent2ID

	agent1Principal := middleware.Principal{
		UserID: agent1UserID,
		Role:   models.RoleAgent,
	}

	// Property belongs to agent 2
	propID := uuid.New()
	repo.properties[propID] = &models.Property{
		ID:             propID,
		ListingAgentID: &agent2ID,
		Status:         models.StatusDraft,
		Title:          "Listing Milik Agen 2",
	}

	// Agent 1 attempts to get Agent 2's property -> should return 404
	_, err := svc.GetDetail(context.Background(), agent1Principal, propID)
	if err == nil {
		t.Fatal("expected 404 accessing other agent property, got nil")
	}

	var appErr *apperror.Error
	if !errors.As(err, &appErr) {
		t.Fatalf("expected apperror.Error, got %T", err)
	}
	if appErr.Status != http.StatusNotFound {
		t.Errorf("expected 404, got %d", appErr.Status)
	}
}

func TestTrackPublicEvent(t *testing.T) {
	repo := newMockRepo()
	svc := NewService(repo, nil, nil, "https://media.test", "https://masterpro.test")

	propID := uuid.New()
	repo.properties[propID] = &models.Property{
		ID:          propID,
		Slug:        "rumah-batam-centre",
		PublishedAt: func() *time.Time { n := time.Now(); return &n }(), Visibility: models.VisibilityPublic,
	}

	if err := svc.TrackPublicEvent(context.Background(), "rumah-batam-centre", "whatsapp_click"); err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if repo.properties[propID].WhatsappClickCount != 1 {
		t.Errorf("expected WhatsappClickCount=1, got %d", repo.properties[propID].WhatsappClickCount)
	}

	if err := svc.TrackPublicEvent(context.Background(), "rumah-batam-centre", "view"); err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if repo.properties[propID].ViewCount != 1 {
		t.Errorf("expected ViewCount=1, got %d", repo.properties[propID].ViewCount)
	}

	if err := svc.TrackPublicEvent(context.Background(), "tidak-ada", "whatsapp_click"); err == nil {
		t.Fatal("expected 404 for unknown slug, got nil")
	}
}
