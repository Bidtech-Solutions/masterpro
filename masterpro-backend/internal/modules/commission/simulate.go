package commission

import (
	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
)

// Batas harga simulator (API.md §7.10). Penjualan sungguhan tidak dibatasi atas oleh nilai ini.
const (
	MinSimulationPrice int64 = 1
	MaxSimulationPrice int64 = 1_000_000_000_000
)

// Agen dan leader rekaan: mesin komisi hanya butuh identitas yang tidak kosong dan berbeda.
var (
	simulatedListingAgent  = uuid.MustParse("00000000-0000-4000-8000-000000000001")
	simulatedListingLeader = uuid.MustParse("00000000-0000-4000-8000-000000000002")
	simulatedClosingAgent  = uuid.MustParse("00000000-0000-4000-8000-000000000003")
	simulatedClosingLeader = uuid.MustParse("00000000-0000-4000-8000-000000000004")
)

// SimulationSide menggambarkan siapa yang mengerjakan satu sisi dan apakah agennya punya leader.
type SimulationSide struct {
	WorkedBy  BeneficiaryType
	HasLeader bool
}

// SimulationInput adalah skenario simulator publik. Tidak ada data agen sungguhan.
type SimulationInput struct {
	Price   int64
	Listing SimulationSide
	Closing SimulationSide
}

// SimulatedSide adalah pembagian satu sisi dalam simulasi.
type SimulatedSide struct {
	Side        Side            `json:"side"`
	Amount      int64           `json:"amount"`
	WorkedBy    BeneficiaryType `json:"worked_by"`
	Agent       int64           `json:"agent"`
	CompanyNet  int64           `json:"company_net"`
	CompanySide int64           `json:"company_side"`
	Referral    int64           `json:"referral"`
	Sharing     int64           `json:"sharing"`
}

// SimulationTotals menjumlahkan kedua sisi. Agent + Company + Referral + Sharing = komisi kotor.
type SimulationTotals struct {
	Agent    int64 `json:"agent"`
	Company  int64 `json:"company"`
	Referral int64 `json:"referral"`
	Sharing  int64 `json:"sharing"`
}

// Simulation adalah hasil simulator (B9).
type Simulation struct {
	Price           int64            `json:"price"`
	GrossCommission int64            `json:"gross_commission"`
	Rates           Rates            `json:"rates"`
	Sides           [2]SimulatedSide `json:"sides"`
	Totals          SimulationTotals `json:"totals"`
}

// Simulate menjalankan mesin komisi yang sama dengan penjualan sungguhan (Calculate)
// untuk agen rekaan yang aktif. Urutan sisi pada hasil: closing, lalu listing.
func Simulate(input SimulationInput) (Simulation, error) {
	result, err := Calculate(Input{
		Price:       input.Price,
		ListingType: models.ListingSale,
		Listing:     simulatedParticipant(input.Listing, simulatedListingAgent, simulatedListingLeader),
		Closing:     simulatedParticipant(input.Closing, simulatedClosingAgent, simulatedClosingLeader),
	})
	if err != nil {
		return Simulation{}, err
	}

	simulation := Simulation{Price: input.Price, GrossCommission: result.GrossCommission, Rates: result.Rates}
	// result.Sides berurutan listing, closing; simulator menampilkan closing lebih dulu.
	for i, side := range [2]SideResult{result.Sides[1], result.Sides[0]} {
		item := SimulatedSide{Side: side.Side, Amount: side.Amount, WorkedBy: side.WorkedBy}
		for _, entry := range side.Entries {
			switch entry.Kind {
			case AgentCommission:
				item.Agent += entry.Amount
			case CompanyNet:
				item.CompanyNet += entry.Amount
			case CompanySide:
				item.CompanySide += entry.Amount
			case Referral:
				item.Referral += entry.Amount
			case Sharing:
				item.Sharing += entry.Amount
			}
		}
		simulation.Sides[i] = item
		simulation.Totals.Agent += item.Agent
		simulation.Totals.Company += item.CompanyNet + item.CompanySide
		simulation.Totals.Referral += item.Referral
		simulation.Totals.Sharing += item.Sharing
	}
	return simulation, nil
}

func simulatedParticipant(side SimulationSide, agent, leader uuid.UUID) *Participant {
	if side.WorkedBy != AgentBeneficiary {
		return nil
	}
	participant := &Participant{AgentID: agent, Status: models.AgentActive}
	if side.HasLeader {
		participant.LeaderID = leader
	}
	return participant
}
