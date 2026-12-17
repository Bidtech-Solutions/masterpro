package sale

import (
	"net/http"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/commission"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

func TestPreviewUsesExitDateInWIB(t *testing.T) {
	exitedAt := time.Date(2026, 12, 3, 9, 0, 0, 0, wib)
	listing := &models.Agent{ID: uuid.New(), Status: models.AgentExited, ExitedAt: &exitedAt}
	current := saleScenario(listing)

	before, err := prepareSale(current, exitedAt.AddDate(0, 0, -1), nil)
	if err != nil {
		t.Fatal(err)
	}
	after, err := prepareSale(current, exitedAt, nil)
	if err != nil {
		t.Fatal(err)
	}
	if before.preview.Sides[0].Agent == nil || before.preview.Sides[0].Agent.ID != listing.ID {
		t.Fatal("penjualan sebelum tanggal keluar harus memakai agen listing sebelumnya")
	}
	if after.preview.Sides[0].Agent != nil || after.preview.Sides[0].WorkedBy != commission.CompanyBeneficiary {
		t.Fatal("pada tanggal keluar, sisi listing harus masuk ke perusahaan")
	}
	if len(after.preview.Warnings) != 1 || after.preview.Warnings[0].Code != "LISTING_AGENT_EXITED" {
		t.Fatalf("peringatan agen keluar = %+v", after.preview.Warnings)
	}
}

func TestPreviewKeyChangesWhenLeaderChanges(t *testing.T) {
	leaderID := uuid.New()
	listing := &models.Agent{ID: uuid.New(), LeaderID: &leaderID, Status: models.AgentActive}
	leader := &models.Agent{ID: leaderID, Status: models.AgentStatus(models.UserInactive)}
	current := saleScenario(listing)
	current.leaders = map[uuid.UUID]*models.Agent{leaderID: leader}
	day := time.Date(2026, 12, 2, 0, 0, 0, 0, wib)
	before, err := prepareSale(current, day, nil)
	if err != nil {
		t.Fatal(err)
	}
	if before.preview.Sides[0].Leader == nil || before.preview.Sides[0].Leader.ID != leaderID {
		t.Fatal("leader nonaktif tetap menerima bagiannya")
	}
	listing.LeaderID = nil
	after, err := prepareSale(current, day, nil)
	if err != nil {
		t.Fatal(err)
	}
	if before.preview.PriceSnapshot != after.preview.PriceSnapshot || before.preview.PreviewKey == after.preview.PreviewKey {
		t.Fatal("perubahan bagian leader harus membatalkan kunci pratinjau meski harga tetap")
	}
}

func saleScenario(listing *models.Agent) scenario {
	published := time.Now()
	return scenario{
		property: models.Property{
			ID: uuid.New(), Title: "Listing Uji", Price: 100_000_000,
			ListingType: models.ListingSale, PublishedAt: &published, Availability: models.AvailabilityOpen,
			CommissionGrossBps: 300, CommissionListingSideBps: 2500, CommissionAgentBps: 8000,
		},
		listing: listing,
	}
}

func TestPreviewRejectsDateBeforeListingCreated(t *testing.T) {
	current := saleScenario(nil)
	// Dibuat 3 Des pukul 01.00 WIB (masih 2 Des di UTC): batasnya tanggal WIB, yaitu 3 Des.
	current.property.CreatedAt = time.Date(2026, 12, 2, 18, 0, 0, 0, time.UTC)

	_, err := prepareSale(current, time.Date(2026, 12, 2, 0, 0, 0, 0, wib), nil)
	appErr, ok := apperror.As(err)
	if !ok || appErr.Status != http.StatusUnprocessableEntity || len(appErr.Details) != 1 ||
		appErr.Details[0].Field != "sold_at" || appErr.Details[0].Code != "before_listing" {
		t.Fatalf("tanggal sebelum listing dibuat harus ditolak, dapat %v", err)
	}
	if _, err := prepareSale(current, time.Date(2026, 12, 3, 0, 0, 0, 0, wib), nil); err != nil {
		t.Fatalf("tanggal yang sama dengan pembuatan listing harus diterima: %v", err)
	}
}

func TestSoldDateKeepsCalendarDay(t *testing.T) {
	day := time.Date(2026, 12, 9, 0, 0, 0, 0, wib)
	got := soldDate(day)
	if want := time.Date(2026, 12, 9, 0, 0, 0, 0, time.UTC); !got.Equal(want) {
		t.Fatalf("closed_at/sold_at = %s, ingin %s (bukan mundur ke 8 Des)", got, want)
	}
}
