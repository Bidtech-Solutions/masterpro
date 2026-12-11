package commission

import (
	"context"
	"errors"
	"slices"
	"strings"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
)

type Service struct{ repo *Repository }

func NewService(repo *Repository) *Service { return &Service{repo: repo} }

func (s *Service) Summary(ctx context.Context, who middleware.Principal, requested string) (summary, error) {
	id, err := s.scope(ctx, who, requested, true)
	if err != nil {
		return summary{}, err
	}
	return s.repo.summary(ctx, id)
}

func (s *Service) Entries(ctx context.Context, who middleware.Principal, requested, kind, status, from, to string, p pagination.Params) ([]entry, pagination.Meta, error) {
	id, err := s.scope(ctx, who, requested, false)
	if err != nil {
		return nil, pagination.Meta{}, err
	}
	query, err := parseEntryQuery(kind, status, from, to)
	if err != nil {
		return nil, pagination.Meta{}, err
	}
	query.AgentID = id
	return s.repo.entries(ctx, query, p)
}

func invalidFilter(field, message string) error {
	return apperror.Validation(apperror.FieldError{Field: field, Code: "invalid", Message: message})
}

func (s *Service) scope(ctx context.Context, who middleware.Principal, requested string, required bool) (uuid.UUID, error) {
	var id uuid.UUID
	var err error
	switch who.Role {
	case models.RoleAgent:
		if requested != "" {
			return uuid.Nil, apperror.Forbidden()
		}
		id, err = s.repo.agentID(ctx, "user_id", who.UserID)
	case models.RoleAdmin:
		if requested == "" && !required {
			return uuid.Nil, nil
		}
		selected, parseErr := uuid.Parse(requested)
		if parseErr != nil || selected == uuid.Nil {
			return uuid.Nil, invalidFilter("agent_id", "Pilih agen yang valid")
		}
		id, err = s.repo.agentID(ctx, "id", selected)
	default:
		return uuid.Nil, apperror.Forbidden()
	}
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return uuid.Nil, apperror.NotFound("Agen")
	}
	return id, err
}

func parseEntryQuery(kind, status, from, to string) (entryQuery, error) {
	kinds, err := parseOptions("kind", kind, []string{"listing", "closing", "referral", "sharing"})
	if err != nil {
		return entryQuery{}, err
	}
	statuses, err := parseOptions("status", status, []string{"unpaid", "paid", "forfeited"})
	if err != nil {
		return entryQuery{}, err
	}
	for _, date := range []struct{ field, value string }{{"from", from}, {"to", to}} {
		if date.value == "" {
			continue
		}
		day, err := time.Parse(time.DateOnly, date.value)
		if err != nil || day.Year() < 1 || day.Format(time.DateOnly) != date.value {
			return entryQuery{}, invalidFilter(date.field, "Gunakan format tanggal YYYY-MM-DD")
		}
	}
	if from != "" && to != "" && from > to {
		return entryQuery{}, invalidFilter("to", "Tanggal akhir harus sama atau setelah tanggal awal")
	}
	return entryQuery{Kinds: kinds, Statuses: statuses, From: from, To: to}, nil
}

func parseOptions(field, raw string, allowed []string) ([]string, error) {
	if raw == "" {
		return nil, nil
	}
	values := strings.Split(raw, ",")
	for i, value := range values {
		values[i] = strings.TrimSpace(value)
		if !slices.Contains(allowed, values[i]) {
			return nil, invalidFilter(field, "Pilihan filter tidak valid")
		}
	}
	return values, nil
}
