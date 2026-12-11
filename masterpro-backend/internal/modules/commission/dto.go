package commission

import "github.com/google/uuid"

type balance struct {
	Unpaid int64 `json:"unpaid"`
	Paid   int64 `json:"paid"`
}

type summary struct {
	ByKind map[string]balance `json:"by_kind"`
	Totals balance            `json:"totals"`
}

type entryProperty struct {
	ID    uuid.UUID `json:"id"`
	Code  string    `json:"code"`
	Title string    `json:"title"`
}

type entry struct {
	ID       uuid.UUID     `json:"id"`
	SaleID   uuid.UUID     `json:"sale_id"`
	Property entryProperty `json:"property" gorm:"embedded;embeddedPrefix:property_"`
	Side     string        `json:"side"`
	Kind     string        `json:"kind"`
	Amount   int64         `json:"amount"`
	Status   string        `json:"status"`
	PayoutID *uuid.UUID    `json:"payout_id"`
	SoldAt   string        `json:"sold_at"`
}

type entryQuery struct {
	AgentID  uuid.UUID
	Kinds    []string
	Statuses []string
	From     string
	To       string
}
