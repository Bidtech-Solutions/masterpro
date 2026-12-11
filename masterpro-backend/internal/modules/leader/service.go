package leader

import (
	"context"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/agent"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/commission"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/validation"
)

type AgentReader interface {
	GetByID(ctx context.Context, id uuid.UUID) (*agent.AgentResponse, error)
}

type Service struct {
	repo   Repository
	agents AgentReader
}

func NewService(repo Repository, agents AgentReader) *Service {
	return &Service{repo: repo, agents: agents}
}

func (s *Service) Correct(ctx context.Context, agentID, actorID uuid.UUID, req CorrectionRequest) (*agent.AgentResponse, error) {
	if !req.Confirm {
		return nil, apperror.New(http.StatusUnprocessableEntity, apperror.CodeConfirmationRequired, "Konfirmasi koreksi leader terlebih dahulu")
	}

	leaderID, err := validation.LeaderPlacement(req.JoinMethod, req.LeaderID)
	if err != nil {
		return nil, err
	}
	if leaderID != nil && *leaderID == agentID {
		return nil, apperror.New(http.StatusUnprocessableEntity, apperror.CodeLeaderInvalid, "Agen tidak dapat menjadi leader untuk dirinya sendiri")
	}

	reason := strings.TrimSpace(req.Reason)
	if chars := utf8.RuneCountInString(reason); chars < 3 || chars > 255 {
		code := "min_length"
		if chars > 255 {
			code = "max_length"
		}
		return nil, apperror.Validation(apperror.FieldError{
			Field:   "reason",
			Code:    code,
			Message: "Alasan koreksi wajib diisi dengan 3–255 karakter",
		})
	}

	if err := s.repo.Correct(ctx, Correction{
		AgentID: agentID, ActorID: actorID, JoinMethod: req.JoinMethod, LeaderID: leaderID, Reason: reason,
	}); err != nil {
		return nil, err
	}

	return s.agents.GetByID(ctx, agentID)
}

func (s *Service) History(ctx context.Context, agentID uuid.UUID) ([]HistoryEntry, error) {
	return s.repo.History(ctx, agentID)
}

func (s *Service) Network(ctx context.Context, principal middleware.Principal, agentID uuid.UUID) (NetworkSummary, error) {
	byUser := agentID == uuid.Nil
	if (byUser && principal.Role != models.RoleAgent) || (!byUser && !principal.IsAdmin()) {
		return NetworkSummary{}, apperror.Forbidden()
	}
	ownerID := agentID
	if byUser {
		ownerID = principal.UserID
	}
	members, accumulated, err := s.repo.Network(ctx, ownerID, byUser)
	if err != nil {
		return NetworkSummary{}, err
	}
	threshold := commission.MinimumSharingOmset
	return NetworkSummary{
		MemberCount:          len(members),
		AccumulatedOmset:     accumulated,
		SharingBalance:       commission.SharingBalance(accumulated),
		Threshold:            threshold,
		Withdrawable:         accumulated >= threshold,
		RemainingToThreshold: max(0, threshold-accumulated),
		Members:              members,
	}, nil
}
