package models

import (
	"time"

	"github.com/google/uuid"
)

type Sale struct {
	ID              uuid.UUID
	PropertyID      uuid.UUID
	PriceSnapshot   int64
	GrossCommission int64
	ListingAgentID  *uuid.UUID
	ClosingAgentID  *uuid.UUID
	ListingLeaderID *uuid.UUID
	ClosingLeaderID *uuid.UUID
	RatesSnapshot   []byte    `gorm:"type:jsonb"`
	SoldAt          time.Time `gorm:"type:date"`
	CreatedBy       uuid.UUID
	CreatedAt       time.Time

	Property      *Property
	ListingAgent  *Agent
	ClosingAgent  *Agent
	ListingLeader *Agent
	ClosingLeader *Agent
	Creator       *User `gorm:"foreignKey:CreatedBy"`
	Entries       []CommissionEntry
}

type CommissionEntry struct {
	ID              uuid.UUID
	SaleID          uuid.UUID
	Side            string
	BeneficiaryType string
	AgentID         *uuid.UUID
	Kind            string
	Amount          int64
	Status          string
	PayoutID        *uuid.UUID
	CreatedAt       time.Time
}

type SharingProfitEntry struct {
	ID         uuid.UUID
	LeaderID   uuid.UUID
	SaleID     *uuid.UUID
	PayoutID   *uuid.UUID
	OmsetDelta int64
	CreatedAt  time.Time
}

func (SharingProfitEntry) TableName() string { return "sharing_profit_ledger" }
