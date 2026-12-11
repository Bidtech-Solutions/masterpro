package payout

import (
	"time"

	"github.com/google/uuid"
)

type CreateRequest struct {
	AgentID  string   `json:"agent_id"`
	Kind     string   `json:"kind"`
	EntryIDs []string `json:"entry_ids"`
	Amount   *int64   `json:"amount"`
	PaidAt   string   `json:"paid_at"`
	Method   string   `json:"method"`
	Note     string   `json:"note"`
}

type createInput struct {
	AgentID  uuid.UUID
	Kind     string
	EntryIDs []uuid.UUID
	Amount   int64
	PaidAt   time.Time
	Method   string
	Note     string
}

type agentRef struct {
	ID        uuid.UUID `json:"id"`
	AgentCode string    `json:"agent_code"`
	Name      string    `json:"name"`
}

type userRef struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
}

type Result struct {
	ID        uuid.UUID `json:"id"`
	Agent     agentRef  `json:"agent" gorm:"embedded;embeddedPrefix:agent_"`
	Kind      string    `json:"kind"`
	Amount    int64     `json:"amount"`
	PaidAt    string    `json:"paid_at"`
	Method    string    `json:"method"`
	Note      string    `json:"note"`
	InvoiceNo string    `json:"invoice_no"`
	CreatedBy userRef   `json:"created_by" gorm:"embedded;embeddedPrefix:creator_"`
	CreatedAt time.Time `json:"created_at"`
}

type propertyRef struct {
	ID    uuid.UUID `json:"id"`
	Code  string    `json:"code"`
	Title string    `json:"title"`
}

type Item struct {
	ID       uuid.UUID   `json:"id"`
	SaleID   uuid.UUID   `json:"sale_id"`
	Property propertyRef `json:"property" gorm:"embedded;embeddedPrefix:property_"`
	Side     string      `json:"side"`
	Kind     string      `json:"kind"`
	Amount   int64       `json:"amount"`
	Status   string      `json:"status"`
	PayoutID uuid.UUID   `json:"payout_id"`
	SoldAt   string      `json:"sold_at"`
}

type Detail struct {
	Result
	Items          []Item `json:"items"`
	OmsetReduction int64  `json:"omset_reduction,omitempty"`
}

type listFilter struct {
	AgentID *uuid.UUID
	UserID  *uuid.UUID
	Kind    string
	From    string
	To      string
}
