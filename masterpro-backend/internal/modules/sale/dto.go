package sale

import (
	"time"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/modules/commission"
)

type PreviewRequest struct {
	ClosingAgentID *string `json:"closing_agent_id" binding:"omitempty,uuid"`
	SoldAt         string  `json:"sold_at" binding:"required,datetime=2006-01-02"`
}

type ConfirmRequest struct {
	PreviewRequest
	ExpectedPrice int64  `json:"expected_price" binding:"required,gt=0"`
	PreviewKey    string `json:"preview_key" binding:"omitempty,len=64,hexadecimal"`
	Confirm       bool   `json:"confirm"`
}

type PropertyRef struct {
	ID    uuid.UUID `json:"id"`
	Code  string    `json:"code"`
	Title string    `json:"title"`
}

type AgentRef struct {
	ID        uuid.UUID `json:"id"`
	AgentCode string    `json:"agent_code"`
	Name      string    `json:"name"`
}

type UserRef struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
}

type Beneficiary struct {
	Type    commission.BeneficiaryType `json:"type"`
	AgentID *uuid.UUID                 `json:"agent_id"`
}

type PreviewEntry struct {
	Kind        commission.Kind `json:"kind"`
	Beneficiary Beneficiary     `json:"beneficiary"`
	Amount      int64           `json:"amount"`
}

type PreviewSide struct {
	Side     commission.Side            `json:"side"`
	Amount   int64                      `json:"amount"`
	WorkedBy commission.BeneficiaryType `json:"worked_by"`
	Agent    *AgentRef                  `json:"agent"`
	Leader   *AgentRef                  `json:"leader"`
	Entries  []PreviewEntry             `json:"entries"`
}

type Warning struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

type Preview struct {
	Property        PropertyRef      `json:"property"`
	PriceSnapshot   int64            `json:"price_snapshot"`
	GrossCommission int64            `json:"gross_commission"`
	Rates           commission.Rates `json:"rates"`
	Sides           [2]PreviewSide   `json:"sides"`
	Warnings        []Warning        `json:"warnings"`
	PreviewKey      string           `json:"preview_key"`
}

type Entry struct {
	ID      uuid.UUID  `json:"id"`
	Side    string     `json:"side"`
	Kind    string     `json:"kind"`
	AgentID *uuid.UUID `json:"agent_id"`
	Amount  int64      `json:"amount"`
	Status  string     `json:"status"`
}

type Detail struct {
	ID              uuid.UUID        `json:"id"`
	Property        PropertyRef      `json:"property"`
	PriceSnapshot   int64            `json:"price_snapshot"`
	GrossCommission int64            `json:"gross_commission"`
	RatesSnapshot   commission.Rates `json:"rates_snapshot"`
	ListingAgent    *AgentRef        `json:"listing_agent"`
	ClosingAgent    *AgentRef        `json:"closing_agent"`
	ListingLeader   *AgentRef        `json:"listing_leader"`
	ClosingLeader   *AgentRef        `json:"closing_leader"`
	SoldAt          string           `json:"sold_at"`
	Entries         []Entry          `json:"entries"`
	CreatedBy       UserRef          `json:"created_by"`
	CreatedAt       time.Time        `json:"created_at"`
}
