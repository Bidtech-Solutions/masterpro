package commission

import (
	"errors"
	"fmt"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
)

var (
	ErrInvalidPrice       = errors.New("harga jual harus lebih dari nol")
	ErrNotForSale         = errors.New("komisi hanya untuk listing jual")
	ErrInvalidParticipant = errors.New("agen atau leader pada sisi komisi tidak valid")
)

const (
	grossPercent       = 3
	listingSidePercent = 25
	agentPercent       = 80
	referralPercent    = 25
	sharingPercent     = 4
)

type Rates struct {
	GrossPercent       int64 `json:"gross_percent"`
	ListingSidePercent int64 `json:"listing_side_percent"`
	ClosingSidePercent int64 `json:"closing_side_percent"`
	AgentPercent       int64 `json:"agent_percent"`
	CompanyPercent     int64 `json:"company_percent"`
	ReferralPercent    int64 `json:"referral_percent"`
	SharingPercent     int64 `json:"sharing_percent"`
}

type Side string

const (
	ListingSide Side = "listing"
	ClosingSide Side = "closing"
)

type BeneficiaryType string

const (
	AgentBeneficiary   BeneficiaryType = "agent"
	CompanyBeneficiary BeneficiaryType = "company"
)

type Kind string

const (
	AgentCommission Kind = "agent"
	Referral        Kind = "referral"
	Sharing         Kind = "sharing"
	CompanyNet      Kind = "company_net"
	CompanySide     Kind = "company_side"
)

// Participant adalah agen pada salah satu sisi penjualan. LeaderID kosong untuk
// agen generasi pertama. Status mengikuti kondisi agen pada tanggal penjualan.
type Participant struct {
	AgentID  uuid.UUID
	LeaderID uuid.UUID
	Status   models.AgentStatus
}

// Input memakai nil untuk sisi yang dikerjakan perusahaan.
type Input struct {
	Price       int64
	ListingType models.ListingType
	Listing     *Participant
	Closing     *Participant
}

// Entry adalah pembagian positif di satu sisi. AgentID kosong bagi perusahaan.
type Entry struct {
	Kind        Kind
	Beneficiary BeneficiaryType
	AgentID     uuid.UUID
	Amount      int64
}

// OmsetContribution menyimpan bagian agen yang menambah omset leader langsung.
type OmsetContribution struct {
	LeaderID uuid.UUID
	Amount   int64
}

type SideResult struct {
	Side     Side
	WorkedBy BeneficiaryType
	Amount   int64
	Entries  []Entry
	Omset    *OmsetContribution
}

type Result struct {
	Rates           Rates
	GrossCommission int64
	Sides           [2]SideResult
}

// Calculate membagi komisi listing dan closing secara terpisah. Pembagian
// menghasilkan entri rupiah bulat yang jumlahnya sama dengan komisi kotor.
func Calculate(input Input) (Result, error) {
	if input.ListingType != models.ListingSale {
		return Result{}, ErrNotForSale
	}
	if input.Price <= 0 {
		return Result{}, ErrInvalidPrice
	}
	if !validParticipant(input.Listing) {
		return Result{}, fmt.Errorf("%w: listing", ErrInvalidParticipant)
	}
	if !validParticipant(input.Closing) {
		return Result{}, fmt.Errorf("%w: closing", ErrInvalidParticipant)
	}

	listing := input.Listing
	if listing != nil && listing.Status == models.AgentExited {
		listing = nil
	}
	gross := floorPercent(input.Price, grossPercent)
	listingAmount := floorPercent(gross, listingSidePercent)

	return Result{
		Rates: Rates{
			GrossPercent:       grossPercent,
			ListingSidePercent: listingSidePercent,
			ClosingSidePercent: 100 - listingSidePercent,
			AgentPercent:       agentPercent,
			CompanyPercent:     100 - referralPercent - sharingPercent,
			ReferralPercent:    referralPercent,
			SharingPercent:     sharingPercent,
		},
		GrossCommission: gross,
		Sides: [2]SideResult{
			calculateSide(ListingSide, listingAmount, listing),
			calculateSide(ClosingSide, gross-listingAmount, input.Closing),
		},
	}, nil
}

func validParticipant(participant *Participant) bool {
	return participant == nil || (participant.AgentID != uuid.Nil && participant.AgentID != participant.LeaderID)
}

func calculateSide(side Side, amount int64, participant *Participant) SideResult {
	result := SideResult{
		Side:     side,
		WorkedBy: CompanyBeneficiary,
		Amount:   amount,
		Entries:  make([]Entry, 0, 4),
	}
	if participant == nil {
		result.addEntry(CompanySide, amount, uuid.Nil)
		return result
	}

	result.WorkedBy = AgentBeneficiary
	agentAmount := floorPercent(amount, agentPercent)
	fee := amount - agentAmount
	result.addEntry(AgentCommission, agentAmount, participant.AgentID)

	var referral, sharing int64
	if participant.LeaderID != uuid.Nil {
		referral = floorPercent(fee, referralPercent)
		sharing = floorPercent(fee, sharingPercent)
		result.addEntry(Referral, referral, participant.LeaderID)
		result.addEntry(Sharing, sharing, participant.LeaderID)
		if agentAmount > 0 {
			result.Omset = &OmsetContribution{LeaderID: participant.LeaderID, Amount: agentAmount}
		}
	}

	result.addEntry(CompanyNet, fee-referral-sharing, uuid.Nil)
	return result
}

func (side *SideResult) addEntry(kind Kind, amount int64, agentID uuid.UUID) {
	if amount == 0 {
		return
	}
	beneficiary := CompanyBeneficiary
	if agentID != uuid.Nil {
		beneficiary = AgentBeneficiary
	}
	side.Entries = append(side.Entries, Entry{
		Kind:        kind,
		Beneficiary: beneficiary,
		AgentID:     agentID,
		Amount:      amount,
	})
}

// floorPercent memisahkan bagian bulat dan sisa agar berlaku untuk harga BIGINT
// tanpa mengalikan nilai rupiah penuh dengan persen.
func floorPercent(amount, percent int64) int64 {
	return (amount/100)*percent + (amount%100)*percent/100
}
