package commission

import (
	"errors"
	"math"
	"net/http"
	"testing"

	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

func agentSide(hasLeader bool) SimulationSide {
	return SimulationSide{WorkedBy: AgentBeneficiary, HasLeader: hasLeader}
}

var companySide = SimulationSide{WorkedBy: CompanyBeneficiary}

func TestSimulateMatchesPRDExample(t *testing.T) {
	got, err := Simulate(SimulationInput{Price: 1_000_000_000, Listing: agentSide(true), Closing: agentSide(true)})
	if err != nil {
		t.Fatal(err)
	}
	want := Simulation{
		Price: 1_000_000_000, GrossCommission: 30_000_000, Rates: got.Rates,
		Sides: [2]SimulatedSide{
			{Side: ClosingSide, Amount: 22_500_000, WorkedBy: AgentBeneficiary, Agent: 18_000_000, CompanyNet: 3_195_000, Referral: 1_125_000, Sharing: 180_000},
			{Side: ListingSide, Amount: 7_500_000, WorkedBy: AgentBeneficiary, Agent: 6_000_000, CompanyNet: 1_065_000, Referral: 375_000, Sharing: 60_000},
		},
		Totals: SimulationTotals{Agent: 24_000_000, Company: 4_260_000, Referral: 1_500_000, Sharing: 240_000},
	}
	if got != want {
		t.Fatalf("hasil = %+v\ningin  %+v", got, want)
	}
	rates := Rates{GrossBps: 300, ListingSideBps: 2500, AgentBps: 8000, GrossPercent: 3, ListingSidePercent: 25, ClosingSidePercent: 75, AgentPercent: 80, CompanyPercent: 71, ReferralPercent: 25, SharingPercent: 4}
	if got.Rates != rates {
		t.Fatalf("rates = %+v, ingin %+v", got.Rates, rates)
	}
}

func TestSimulateSideScenarios(t *testing.T) {
	tests := []struct {
		name    string
		listing SimulationSide
		closing SimulationSide
		totals  SimulationTotals
		closed  SimulatedSide
		listed  SimulatedSide
	}{
		{
			name:    "sisi perusahaan seluruhnya masuk company_side",
			listing: companySide, closing: companySide,
			totals: SimulationTotals{Company: 30_000_000},
			closed: SimulatedSide{Side: ClosingSide, Amount: 22_500_000, WorkedBy: CompanyBeneficiary, CompanySide: 22_500_000},
			listed: SimulatedSide{Side: ListingSide, Amount: 7_500_000, WorkedBy: CompanyBeneficiary, CompanySide: 7_500_000},
		},
		{
			name:    "agen generasi pertama: referral dan sharing masuk perusahaan",
			listing: agentSide(false), closing: agentSide(false),
			totals: SimulationTotals{Agent: 24_000_000, Company: 6_000_000},
			closed: SimulatedSide{Side: ClosingSide, Amount: 22_500_000, WorkedBy: AgentBeneficiary, Agent: 18_000_000, CompanyNet: 4_500_000},
			listed: SimulatedSide{Side: ListingSide, Amount: 7_500_000, WorkedBy: AgentBeneficiary, Agent: 6_000_000, CompanyNet: 1_500_000},
		},
		{
			name:    "hanya closing oleh agen",
			listing: companySide, closing: agentSide(true),
			totals: SimulationTotals{Agent: 18_000_000, Company: 10_695_000, Referral: 1_125_000, Sharing: 180_000},
			closed: SimulatedSide{Side: ClosingSide, Amount: 22_500_000, WorkedBy: AgentBeneficiary, Agent: 18_000_000, CompanyNet: 3_195_000, Referral: 1_125_000, Sharing: 180_000},
			listed: SimulatedSide{Side: ListingSide, Amount: 7_500_000, WorkedBy: CompanyBeneficiary, CompanySide: 7_500_000},
		},
		{
			name:    "has_leader diabaikan pada sisi perusahaan",
			listing: SimulationSide{WorkedBy: CompanyBeneficiary, HasLeader: true}, closing: companySide,
			totals: SimulationTotals{Company: 30_000_000},
			closed: SimulatedSide{Side: ClosingSide, Amount: 22_500_000, WorkedBy: CompanyBeneficiary, CompanySide: 22_500_000},
			listed: SimulatedSide{Side: ListingSide, Amount: 7_500_000, WorkedBy: CompanyBeneficiary, CompanySide: 7_500_000},
		},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, err := Simulate(SimulationInput{Price: 1_000_000_000, Listing: tc.listing, Closing: tc.closing})
			if err != nil {
				t.Fatal(err)
			}
			if got.Totals != tc.totals || got.Sides[0] != tc.closed || got.Sides[1] != tc.listed {
				t.Fatalf("hasil = %+v", got)
			}
		})
	}
}

func TestSimulateUsesSameEngineAndKeepsInvariant(t *testing.T) {
	prices := []int64{1, 99, 100, 1_234_567, 333_333_333, 1_250_000_001, MaxSimulationPrice}
	sides := []SimulationSide{agentSide(true), agentSide(false), companySide}
	for _, price := range prices {
		for _, listing := range sides {
			for _, closing := range sides {
				got, err := Simulate(SimulationInput{Price: price, Listing: listing, Closing: closing})
				if err != nil {
					t.Fatalf("harga %d: %v", price, err)
				}
				total := got.Totals.Agent + got.Totals.Company + got.Totals.Referral + got.Totals.Sharing
				if total != got.GrossCommission {
					t.Fatalf("harga %d: jumlah %d != komisi kotor %d (%+v)", price, total, got.GrossCommission, got)
				}
				direct, err := Calculate(Input{
					Price: price, ListingType: "sale",
					Listing: simulatedParticipant(listing, simulatedListingAgent, simulatedListingLeader),
					Closing: simulatedParticipant(closing, simulatedClosingAgent, simulatedClosingLeader),
				})
				if err != nil || direct.GrossCommission != got.GrossCommission ||
					direct.Sides[0].Amount != got.Sides[1].Amount || direct.Sides[1].Amount != got.Sides[0].Amount {
					t.Fatalf("harga %d: simulator berbeda dari Calculate: %+v vs %+v (%v)", price, got, direct, err)
				}
			}
		}
	}
}

func TestSimulateRejectsInvalidPrice(t *testing.T) {
	for _, price := range []int64{0, -1} {
		if _, err := Simulate(SimulationInput{Price: price, Listing: agentSide(true), Closing: agentSide(true)}); !errors.Is(err, ErrInvalidPrice) {
			t.Fatalf("harga %d: error = %v", price, err)
		}
	}
	if _, err := Simulate(SimulationInput{Price: math.MaxInt64, Listing: agentSide(true), Closing: agentSide(true)}); err != nil {
		t.Fatalf("harga sangat besar tidak boleh meluap: %v", err)
	}
}

func TestParseSimulation(t *testing.T) {
	query := func(values map[string]string) func(string) string {
		return func(key string) string { return values[key] }
	}
	got, err := parseSimulation(query(map[string]string{"price": "1000000000"}))
	if err != nil || got != (SimulationInput{Price: 1_000_000_000, Listing: agentSide(true), Closing: agentSide(true)}) {
		t.Fatalf("nilai bawaan salah: %+v, %v", got, err)
	}
	got, err = parseSimulation(query(map[string]string{
		"price": "1000000000000", "listing_by": "company", "closing_by": "agent", "closing_has_leader": "false",
	}))
	if err != nil || got.Price != MaxSimulationPrice || got.Listing.WorkedBy != CompanyBeneficiary ||
		got.Closing != agentSide(false) {
		t.Fatalf("parameter tidak terbaca: %+v, %v", got, err)
	}

	invalid := []struct {
		name  string
		query map[string]string
		field string
	}{
		{"tanpa harga", map[string]string{}, "price"},
		{"nol", map[string]string{"price": "0"}, "price"},
		{"negatif", map[string]string{"price": "-5"}, "price"},
		{"bertanda plus", map[string]string{"price": "+5"}, "price"},
		{"pecahan", map[string]string{"price": "1000.5"}, "price"},
		{"huruf", map[string]string{"price": "1e9"}, "price"},
		{"melebihi batas", map[string]string{"price": "1000000000001"}, "price"},
		{"terlalu panjang", map[string]string{"price": "99999999999999999999"}, "price"},
		{"listing_by salah", map[string]string{"price": "1", "listing_by": "admin"}, "listing_by"},
		{"closing_by salah", map[string]string{"price": "1", "closing_by": "Agent"}, "closing_by"},
		{"listing_has_leader salah", map[string]string{"price": "1", "listing_has_leader": "1"}, "listing_has_leader"},
		{"closing_has_leader salah", map[string]string{"price": "1", "closing_has_leader": "ya"}, "closing_has_leader"},
	}
	for _, tc := range invalid {
		t.Run(tc.name, func(t *testing.T) {
			_, err := parseSimulation(query(tc.query))
			var appErr *apperror.Error
			if !errors.As(err, &appErr) || appErr.Status != http.StatusUnprocessableEntity ||
				len(appErr.Details) != 1 || appErr.Details[0].Field != tc.field {
				t.Fatalf("error = %v, ingin 422 field %s", err, tc.field)
			}
		})
	}
}
