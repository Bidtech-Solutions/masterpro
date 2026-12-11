package agent

import (
	"context"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/revalidate"
)

var exitWIB = time.FixedZone("WIB", 7*60*60)

type PreviewExitRequest struct {
	ExitedAt string `json:"exited_at"`
}

type ExitRequest struct {
	ExitedAt   string `json:"exited_at"`
	Reason     string `json:"reason"`
	Confirm    bool   `json:"confirm"`
	PreviewKey string `json:"preview_key"`
}

type exitInput struct {
	date       string
	reason     string
	previewKey string
}

type ExitMember struct {
	AgentID   uuid.UUID `json:"agent_id"`
	AgentCode string    `json:"agent_code"`
	Name      string    `json:"name"`
}

type ExitFunds struct {
	ReferralUnpaid int64 `json:"referral_unpaid"`
	SharingBalance int64 `json:"sharing_balance"`
	Total          int64 `json:"total"`
}

type ExitPreview struct {
	Agent             LeaderSummary `json:"agent"`
	ExitedAt          string        `json:"exited_at"`
	Forfeited         ExitFunds     `json:"forfeited"`
	MemberCount       int           `json:"member_count"`
	Members           []ExitMember  `json:"members"`
	ListingsTakenOver int64         `json:"listings_taken_over"`
	PreviewKey        string        `json:"preview_key"`
}

func (s *service) PreviewExit(ctx context.Context, id uuid.UUID, req PreviewExitRequest) (ExitPreview, error) {
	exitedAt, err := validateExitDate(req.ExitedAt, time.Now())
	if err != nil {
		return ExitPreview{}, err
	}
	return s.repo.PreviewExit(ctx, id, exitedAt)
}

func (s *service) Exit(ctx context.Context, id, actorID uuid.UUID, req ExitRequest) (*AgentResponse, error) {
	if !req.Confirm || req.PreviewKey == "" {
		return nil, apperror.New(http.StatusUnprocessableEntity, apperror.CodeConfirmationRequired, "Tinjau dan konfirmasi pengeluaran agen")
	}
	date, err := validateExitDate(req.ExitedAt, time.Now())
	if err != nil {
		return nil, err
	}
	reason := strings.TrimSpace(req.Reason)
	if reason == "" || utf8.RuneCountInString(reason) > 255 {
		return nil, apperror.Validation(apperror.FieldError{
			Field: "reason", Code: "invalid", Message: "Alasan keluar wajib diisi, maksimal 255 karakter",
		})
	}
	agent, slugs, err := s.repo.Exit(ctx, id, actorID, exitInput{date: date, reason: reason, previewKey: req.PreviewKey})
	if err != nil {
		return nil, err
	}
	if s.reval != nil && len(slugs) > 0 {
		tags := []string{revalidate.TagPropertiesList}
		for _, slug := range slugs {
			tags = append(tags, revalidate.PropertyTag(slug))
		}
		s.reval.Trigger(tags...)
	}
	return s.toResponse(agent, AgentListingCounts{}), nil
}

func validateExitDate(value string, now time.Time) (string, error) {
	today := now.In(exitWIB).Format(time.DateOnly)
	if value == "" {
		return today, nil
	}
	day, err := time.Parse(time.DateOnly, value)
	if err != nil || day.Year() < 1 || day.Format(time.DateOnly) != value || value > today {
		return "", apperror.Validation(apperror.FieldError{
			Field: "exited_at", Code: "invalid", Message: "Masukkan tanggal keluar yang valid dan tidak di masa depan",
		})
	}
	return value, nil
}
