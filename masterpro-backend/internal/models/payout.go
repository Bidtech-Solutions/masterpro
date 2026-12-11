package models

import (
	"time"

	"github.com/google/uuid"
)

type Payout struct {
	ID          uuid.UUID
	AgentID     uuid.UUID
	Kind        string
	Amount      int64
	PaidAt      time.Time `gorm:"type:date"`
	Method      string
	Note        string
	InvoiceNo   string
	CreatedBy   uuid.UUID
	CreatedAt   time.Time
	RequestHash []byte
}
