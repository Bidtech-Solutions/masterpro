// Package leader menangani penempatan dan ringkasan jaringan leader (A6, B4; API.md §16.2–16.4).
package leader

import (
	"time"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/agent"
)

type CorrectionRequest struct {
	JoinMethod models.JoinMethod `json:"join_method"`
	LeaderID   *string           `json:"leader_id"`
	Reason     string            `json:"reason"`
	Confirm    bool              `json:"confirm"`
}

type Correction struct {
	AgentID    uuid.UUID
	ActorID    uuid.UUID
	JoinMethod models.JoinMethod
	LeaderID   *uuid.UUID
	Reason     string
}

type HistoryEntry struct {
	ID         string               `json:"id"`
	FromLeader *agent.LeaderSummary `json:"from_leader"`
	ToLeader   *agent.LeaderSummary `json:"to_leader"`
	JoinMethod models.JoinMethod    `json:"join_method"`
	ChangedBy  *HistoryActor        `json:"changed_by"`
	ChangedAt  time.Time            `json:"changed_at"`
	Reason     *string              `json:"reason"`
}

type HistoryActor struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
}

type NetworkMember struct {
	AgentID   uuid.UUID          `json:"agent_id"`
	AgentCode string             `json:"agent_code"`
	Name      string             `json:"name"`
	Status    models.AgentStatus `json:"status"`
	Omset     int64              `json:"omset"`
	JoinedAt  *string            `json:"joined_at"`
}

type NetworkSummary struct {
	MemberCount          int             `json:"member_count"`
	AccumulatedOmset     int64           `json:"accumulated_omset"`
	SharingBalance       int64           `json:"sharing_balance"`
	Threshold            int64           `json:"threshold"`
	Withdrawable         bool            `json:"withdrawable"`
	RemainingToThreshold int64           `json:"remaining_to_threshold"`
	Members              []NetworkMember `json:"members"`
}
