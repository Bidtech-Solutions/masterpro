package commission

import (
	"errors"
	"math"
	"reflect"
	"testing"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
)

func TestCalculatePRDScenarios(t *testing.T) {
	listing := &Participant{AgentID: uuid.New(), LeaderID: uuid.New(), Status: models.AgentActive}
	closing := &Participant{AgentID: uuid.New(), LeaderID: uuid.New(), Status: models.AgentActive}
	firstGeneration := &Participant{AgentID: uuid.New(), Status: models.AgentActive}
	exited := &Participant{AgentID: listing.AgentID, LeaderID: listing.LeaderID, Status: models.AgentExited}
	member := &Participant{AgentID: uuid.New(), LeaderID: listing.AgentID, Status: models.AgentActive}

	tests := []struct {
		name           string
		listing        *Participant
		closing        *Participant
		listingEntries []Entry
		closingEntries []Entry
		companyTotal   int64
	}{
		{
			name:           "agen sama dengan satu leader",
			listing:        listing,
			closing:        listing,
			listingEntries: sponsoredEntries(listing, 6_000_000, 375_000, 60_000, 1_065_000),
			closingEntries: sponsoredEntries(listing, 18_000_000, 1_125_000, 180_000, 3_195_000),
			companyTotal:   4_260_000,
		},
		{
			name:           "agen dan leader berbeda",
			listing:        listing,
			closing:        closing,
			listingEntries: sponsoredEntries(listing, 6_000_000, 375_000, 60_000, 1_065_000),
			closingEntries: sponsoredEntries(closing, 18_000_000, 1_125_000, 180_000, 3_195_000),
			companyTotal:   4_260_000,
		},
		{
			name:           "perusahaan listing agen closing",
			closing:        closing,
			listingEntries: []Entry{companyEntry(CompanySide, 7_500_000)},
			closingEntries: sponsoredEntries(closing, 18_000_000, 1_125_000, 180_000, 3_195_000),
			companyTotal:   10_695_000,
		},
		{
			name:           "agen listing perusahaan closing",
			listing:        listing,
			listingEntries: sponsoredEntries(listing, 6_000_000, 375_000, 60_000, 1_065_000),
			closingEntries: []Entry{companyEntry(CompanySide, 22_500_000)},
			companyTotal:   23_565_000,
		},
		{
			name:           "perusahaan mengerjakan kedua sisi",
			listingEntries: []Entry{companyEntry(CompanySide, 7_500_000)},
			closingEntries: []Entry{companyEntry(CompanySide, 22_500_000)},
			companyTotal:   30_000_000,
		},
		{
			name:    "agen generasi pertama mengerjakan kedua sisi",
			listing: firstGeneration,
			closing: firstGeneration,
			listingEntries: []Entry{
				agentEntry(AgentCommission, firstGeneration.AgentID, 6_000_000),
				companyEntry(CompanyNet, 1_500_000),
			},
			closingEntries: []Entry{
				agentEntry(AgentCommission, firstGeneration.AgentID, 18_000_000),
				companyEntry(CompanyNet, 4_500_000),
			},
			companyTotal: 6_000_000,
		},
		{
			name:           "agen listing sudah keluar",
			listing:        exited,
			closing:        closing,
			listingEntries: []Entry{companyEntry(CompanySide, 7_500_000)},
			closingEntries: sponsoredEntries(closing, 18_000_000, 1_125_000, 180_000, 3_195_000),
			companyTotal:   10_695_000,
		},
		{
			name:           "leader listing bersama member closing",
			listing:        listing,
			closing:        member,
			listingEntries: sponsoredEntries(listing, 6_000_000, 375_000, 60_000, 1_065_000),
			closingEntries: sponsoredEntries(member, 18_000_000, 1_125_000, 180_000, 3_195_000),
			companyTotal:   4_260_000,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := mustCalculate(t, Input{
				Price: 1_000_000_000, ListingType: models.ListingSale, Listing: tt.listing, Closing: tt.closing,
			})
			if result.GrossCommission != 30_000_000 {
				t.Fatalf("komisi kotor = %d", result.GrossCommission)
			}
			wantRates := Rates{
				GrossBps: 300, ListingSideBps: 2500, AgentBps: 8000,
				GrossPercent: 3, ListingSidePercent: 25, ClosingSidePercent: 75, AgentPercent: 80,
				CompanyPercent: 71, ReferralPercent: 25, SharingPercent: 4,
			}
			if result.Rates != wantRates {
				t.Errorf("persentase = %+v, ingin %+v", result.Rates, wantRates)
			}
			checkSide(t, result.Sides[0], ListingSide, 7_500_000, tt.listingEntries)
			checkSide(t, result.Sides[1], ClosingSide, 22_500_000, tt.closingEntries)

			var companyTotal int64
			for _, side := range result.Sides {
				for _, entry := range side.Entries {
					if entry.Beneficiary == CompanyBeneficiary {
						companyTotal += entry.Amount
					}
				}
			}
			if companyTotal != tt.companyTotal {
				t.Errorf("perusahaan mendapat %d, ingin %d", companyTotal, tt.companyTotal)
			}
			checkTotals(t, result)
		})
	}
}

func TestCalculateRounding(t *testing.T) {
	agent := &Participant{AgentID: uuid.New(), LeaderID: uuid.New(), Status: models.AgentActive}
	result := mustCalculate(t, Input{
		Price: 1_000_003_333, ListingType: models.ListingSale, Listing: agent, Closing: agent,
	})
	if result.GrossCommission != 30_000_099 {
		t.Fatalf("komisi kotor = %d, ingin 30000099", result.GrossCommission)
	}
	checkSide(t, result.Sides[0], ListingSide, 7_500_024,
		sponsoredEntries(agent, 6_000_019, 375_001, 60_000, 1_065_004))
	checkSide(t, result.Sides[1], ClosingSide, 22_500_075,
		sponsoredEntries(agent, 18_000_060, 1_125_003, 180_000, 3_195_012))
	checkTotals(t, result)
}

func TestCalculateOmsetWhenSharingRoundsToZero(t *testing.T) {
	agent := &Participant{AgentID: uuid.New(), LeaderID: uuid.New(), Status: models.AgentActive}
	result := mustCalculate(t, Input{Price: 100, ListingType: models.ListingSale, Closing: agent})

	closing := result.Sides[1]
	want := []Entry{agentEntry(AgentCommission, agent.AgentID, 2), companyEntry(CompanyNet, 1)}
	if !reflect.DeepEqual(closing.Entries, want) {
		t.Errorf("entri closing = %+v, ingin %+v", closing.Entries, want)
	}
	if closing.Omset == nil || *closing.Omset != (OmsetContribution{LeaderID: agent.LeaderID, Amount: 2}) {
		t.Errorf("kontribusi omset closing = %+v, ingin 2 untuk leader", closing.Omset)
	}
	checkTotals(t, result)
}

func TestCalculatePriceBoundaries(t *testing.T) {
	agent := &Participant{AgentID: uuid.New(), LeaderID: uuid.New(), Status: models.AgentActive}
	for _, tt := range []struct {
		name  string
		price int64
		gross int64
	}{
		{"satu rupiah", 1, 0},
		{"komisi kotor satu rupiah", 34, 1},
		{"maksimum BIGINT", math.MaxInt64, 276_701_161_105_643_274},
	} {
		t.Run(tt.name, func(t *testing.T) {
			result := mustCalculate(t, Input{
				Price: tt.price, ListingType: models.ListingSale, Listing: agent, Closing: agent,
			})
			if result.GrossCommission != tt.gross {
				t.Errorf("komisi kotor = %d, ingin %d", result.GrossCommission, tt.gross)
			}
			checkTotals(t, result)
		})
	}
}

func TestCalculateRejectsInvalidInputs(t *testing.T) {
	id := uuid.New()
	for _, tt := range []struct {
		name  string
		input Input
		want  error
	}{
		{"harga nol", Input{ListingType: models.ListingSale}, ErrInvalidPrice},
		{"harga negatif", Input{Price: -10, ListingType: models.ListingSale}, ErrInvalidPrice},
		{"sewa", Input{Price: 1_000_000, ListingType: models.ListingRent}, ErrNotForSale},
		{"jenis listing tak dikenal", Input{Price: 1_000_000}, ErrNotForSale},
		{"agen kosong", Input{Price: 1_000_000, ListingType: models.ListingSale, Listing: &Participant{}}, ErrInvalidParticipant},
		{"leader diri sendiri", Input{
			Price: 1_000_000, ListingType: models.ListingSale, Closing: &Participant{AgentID: id, LeaderID: id},
		}, ErrInvalidParticipant},
	} {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := Calculate(tt.input); !errors.Is(err, tt.want) {
				t.Errorf("error = %v, ingin %v", err, tt.want)
			}
		})
	}
}

func FuzzCalculatePreservesGross(f *testing.F) {
	f.Add(int64(1), false, false)
	f.Add(int64(1_000_003_333), true, false)
	f.Add(int64(math.MaxInt64), true, true)

	agent := &Participant{AgentID: uuid.New(), LeaderID: uuid.New(), Status: models.AgentActive}
	f.Fuzz(func(t *testing.T, price int64, agentListings, agentClosing bool) {
		if price <= 0 {
			t.Skip()
		}
		input := Input{Price: price, ListingType: models.ListingSale}
		if agentListings {
			input.Listing = agent
		}
		if agentClosing {
			input.Closing = agent
		}

		checkTotals(t, mustCalculate(t, input))
	})
}

func mustCalculate(t *testing.T, input Input) Result {
	t.Helper()
	result, err := Calculate(input)
	if err != nil {
		t.Fatal(err)
	}
	return result
}

func checkSide(t *testing.T, side SideResult, wantSide Side, wantAmount int64, want []Entry) {
	t.Helper()
	if side.Side != wantSide || side.Amount != wantAmount || !reflect.DeepEqual(side.Entries, want) {
		t.Fatalf("sisi = %+v, ingin %s %d dengan entri %+v", side, wantSide, wantAmount, want)
	}
	if side.WorkedBy != want[0].Beneficiary {
		t.Errorf("pelaksana %s = %s, ingin %s", wantSide, side.WorkedBy, want[0].Beneficiary)
	}
	if len(want) > 1 && want[1].Kind == Referral {
		wantOmset := OmsetContribution{LeaderID: want[1].AgentID, Amount: want[0].Amount}
		if side.Omset == nil || *side.Omset != wantOmset {
			t.Errorf("kontribusi omset %s = %+v, ingin %+v", wantSide, side.Omset, wantOmset)
		}
	} else if side.Omset != nil {
		t.Errorf("sisi %s tidak semestinya menambah omset leader: %+v", wantSide, side.Omset)
	}
}

func checkTotals(t *testing.T, result Result) {
	t.Helper()
	var total int64
	for _, side := range result.Sides {
		var sideTotal int64
		for _, entry := range side.Entries {
			if entry.Amount <= 0 {
				t.Fatalf("entri komisi harus bernilai positif: %+v", entry)
			}
			sideTotal += entry.Amount
		}
		if sideTotal != side.Amount {
			t.Fatalf("jumlah entri %s = %d, ingin %d", side.Side, sideTotal, side.Amount)
		}
		total += sideTotal
	}
	if total != result.GrossCommission {
		t.Fatalf("jumlah entri = %d, ingin %d", total, result.GrossCommission)
	}
}

func sponsoredEntries(agen *Participant, agent, referral, sharing, company int64) []Entry {
	return []Entry{
		agentEntry(AgentCommission, agen.AgentID, agent),
		agentEntry(Referral, agen.LeaderID, referral),
		agentEntry(Sharing, agen.LeaderID, sharing),
		companyEntry(CompanyNet, company),
	}
}

func agentEntry(kind Kind, agentID uuid.UUID, amount int64) Entry {
	return Entry{Kind: kind, Beneficiary: AgentBeneficiary, AgentID: agentID, Amount: amount}
}

func companyEntry(kind Kind, amount int64) Entry {
	return Entry{Kind: kind, Beneficiary: CompanyBeneficiary, Amount: amount}
}

func TestCalculateCustomScheme(t *testing.T) {
	listing := uuid.New()
	closing := uuid.New()
	// Komisi kotor 2,5%, sisi listing 40%, bagian agen 70%.
	result, err := Calculate(Input{
		Scheme:      Scheme{GrossBps: 250, ListingSideBps: 4000, AgentBps: 7000},
		Price:       1_000_000_000,
		ListingType: models.ListingSale,
		Listing:     &Participant{AgentID: listing},
		Closing:     &Participant{AgentID: closing},
	})
	if err != nil {
		t.Fatal(err)
	}
	if result.GrossCommission != 25_000_000 {
		t.Fatalf("komisi kotor = %d, ingin 25000000", result.GrossCommission)
	}
	if got := result.Sides[0].Amount; got != 10_000_000 {
		t.Fatalf("sisi listing = %d, ingin 10000000", got)
	}
	if got := result.Sides[1].Amount; got != 15_000_000 {
		t.Fatalf("sisi closing = %d, ingin 15000000", got)
	}
	var total, agent int64
	for _, side := range result.Sides {
		for _, entry := range side.Entries {
			total += entry.Amount
			if entry.Kind == AgentCommission {
				agent += entry.Amount
			}
		}
	}
	if total != result.GrossCommission {
		t.Fatalf("jumlah entri = %d, ingin %d", total, result.GrossCommission)
	}
	if agent != 17_500_000 { // 70% × 10 jt + 70% × 15 jt
		t.Fatalf("komisi agen = %d, ingin 17500000", agent)
	}
	if result.Rates.GrossBps != 250 || result.Rates.AgentBps != 7000 {
		t.Fatalf("rates tidak memuat skema: %+v", result.Rates)
	}
}

func TestSchemeValidate(t *testing.T) {
	for _, s := range []Scheme{{GrossBps: 0, ListingSideBps: 2500, AgentBps: 8000}, {GrossBps: 10001, ListingSideBps: 2500, AgentBps: 8000}, {GrossBps: 300, ListingSideBps: -1, AgentBps: 8000}, {GrossBps: 300, ListingSideBps: 2500, AgentBps: 10001}} {
		if err := s.Validate(); err == nil {
			t.Errorf("skema %+v seharusnya ditolak", s)
		}
	}
	if err := DefaultScheme.Validate(); err != nil {
		t.Errorf("skema default ditolak: %v", err)
	}
}
