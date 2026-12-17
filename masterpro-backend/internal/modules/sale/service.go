package sale

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/commission"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/revalidate"
)

var wib = time.FixedZone("WIB", 7*60*60)

type Service interface {
	Preview(ctx context.Context, propertyID uuid.UUID, request PreviewRequest) (*Preview, error)
	Confirm(ctx context.Context, propertyID uuid.UUID, actorID uuid.UUID, request ConfirmRequest) (*Detail, error)
	Get(ctx context.Context, propertyID uuid.UUID) (*Detail, error)
}

type service struct {
	repo       Repository
	revalidate *revalidate.Client
}

func NewService(repo Repository, reval *revalidate.Client) Service {
	return &service{repo: repo, revalidate: reval}
}

type prepared struct {
	preview    Preview
	calculated commission.Result
}

func (s *service) Preview(ctx context.Context, propertyID uuid.UUID, request PreviewRequest) (*Preview, error) {
	day, closingID, err := parseRequest(request)
	if err != nil {
		return nil, err
	}
	current, err := s.repo.Preview(ctx, propertyID, closingID)
	if err != nil {
		return nil, mapError(err)
	}
	result, err := prepareSale(current, day, closingID)
	if err != nil {
		return nil, mapError(err)
	}
	return &result.preview, nil
}

func (s *service) Confirm(ctx context.Context, propertyID, actorID uuid.UUID, request ConfirmRequest) (*Detail, error) {
	if !request.Confirm {
		return nil, apperror.New(http.StatusUnprocessableEntity, apperror.CodeConfirmationRequired, "Konfirmasi penjualan wajib")
	}
	day, closingID, err := parseRequest(request.PreviewRequest)
	if err != nil {
		return nil, err
	}
	record, err := s.repo.Confirm(ctx, propertyID, closingID, actorID, day, func(current scenario) (prepared, error) {
		result, err := prepareSale(current, day, closingID)
		if err != nil {
			return prepared{}, err
		}
		if result.preview.PriceSnapshot != request.ExpectedPrice {
			return prepared{}, apperror.Conflict("PRICE_CHANGED", "Harga listing berubah. Tinjau pratinjau kembali")
		}
		if request.PreviewKey != "" && result.preview.PreviewKey != request.PreviewKey {
			return prepared{}, apperror.Conflict("SALE_PREVIEW_CHANGED", "Pembagian komisi berubah. Tinjau pratinjau kembali")
		}
		return result, nil
	})
	if err != nil {
		return nil, mapError(err)
	}
	if s.revalidate != nil {
		s.revalidate.Trigger(revalidate.TagPropertiesList, revalidate.PropertyTag(record.Property.Slug))
	}
	return detail(record)
}

func (s *service) Get(ctx context.Context, propertyID uuid.UUID) (*Detail, error) {
	record, err := s.repo.Get(ctx, propertyID)
	if err != nil {
		return nil, mapError(err)
	}
	return detail(record)
}

func parseRequest(request PreviewRequest) (time.Time, *uuid.UUID, error) {
	day, err := time.ParseInLocation(time.DateOnly, request.SoldAt, wib)
	if err != nil || day.IsZero() || day.After(time.Now().In(wib)) {
		return time.Time{}, nil, apperror.Validation(apperror.FieldError{
			Field: "sold_at", Code: "invalid_date", Message: "Tanggal penjualan harus hari ini atau sebelumnya",
		})
	}
	if request.ClosingAgentID == nil {
		return day, nil, nil
	}
	id, err := uuid.Parse(*request.ClosingAgentID)
	if err != nil || id == uuid.Nil {
		return day, nil, apperror.Validation(apperror.FieldError{
			Field: "closing_agent_id", Code: "invalid", Message: "Pilih agen closing yang valid",
		})
	}
	return day, &id, nil
}

func prepareSale(current scenario, day time.Time, closingID *uuid.UUID) (prepared, error) {
	p := current.property
	if p.ListingType != models.ListingSale {
		return prepared{}, apperror.New(http.StatusUnprocessableEntity, "LISTING_NOT_FOR_SALE", "Komisi penjualan hanya berlaku untuk listing jual")
	}
	if p.PublishedAt == nil || p.Availability != models.AvailabilityOpen {
		return prepared{}, apperror.Conflict(apperror.CodeInvalidStatusTransition, "Listing harus sudah dipublikasikan dan berstatus Terbuka untuk mencatat penjualan")
	}
	if !p.CreatedAt.IsZero() && day.Format(time.DateOnly) < p.CreatedAt.In(wib).Format(time.DateOnly) {
		return prepared{}, apperror.Validation(apperror.FieldError{
			Field: "sold_at", Code: "before_listing", Message: "Tanggal penjualan tidak boleh sebelum listing dibuat",
		})
	}

	if closingID != nil {
		closing := current.closing
		if closing != nil && closing.Status == models.AgentExited {
			return prepared{}, apperror.Conflict("AGENT_EXITED", "Agen closing sudah keluar")
		}
		if closing == nil || closing.Status != models.AgentActive || closing.User == nil || closing.User.Status != models.UserActive {
			return prepared{}, apperror.New(http.StatusUnprocessableEntity, "CLOSING_AGENT_NOT_ACTIVE", "Pilih agen closing yang aktif")
		}
	}

	input := commission.Input{
		Scheme: commission.Scheme{
			GrossBps: int64(p.CommissionGrossBps), ListingSideBps: int64(p.CommissionListingSideBps), AgentBps: int64(p.CommissionAgentBps),
		},
		Price: p.Price, ListingType: p.ListingType,
		Listing: participant(current.listing), Closing: participant(current.closing),
	}
	listingExited := input.Listing != nil && input.Listing.Status == models.AgentExited
	if listingExited && current.listing.ExitedAt != nil &&
		day.Format(time.DateOnly) < current.listing.ExitedAt.In(wib).Format(time.DateOnly) {
		input.Listing.Status = models.AgentActive
		listingExited = false
	}
	calculated, err := commission.Calculate(input)
	if err != nil {
		return prepared{}, err
	}
	preview := Preview{
		Property: propertyRef(&p), PriceSnapshot: p.Price,
		GrossCommission: calculated.GrossCommission, Rates: calculated.Rates,
		Warnings: make([]Warning, 0, 3),
	}
	if listingExited {
		preview.Warnings = append(preview.Warnings, Warning{
			Code: "LISTING_AGENT_EXITED", Message: "Agen listing sudah keluar; sisi listing masuk perusahaan",
		})
	}
	sellers := [2]*models.Agent{current.listing, current.closing}
	for i, side := range calculated.Sides {
		preview.Sides[i] = toPreviewSide(side, sellers[i], current.leaders)
		if side.WorkedBy == commission.AgentBeneficiary && preview.Sides[i].Leader == nil {
			preview.Warnings = append(preview.Warnings, Warning{
				Code: "NO_LEADER", Message: "Porsi referral dan sharing profit agen generasi pertama masuk perusahaan",
			})
		}
	}
	data, err := json.Marshal(preview)
	if err != nil {
		return prepared{}, err
	}
	digest := sha256.Sum256(append(data, day.Format(time.DateOnly)...))
	preview.PreviewKey = hex.EncodeToString(digest[:])
	return prepared{preview: preview, calculated: calculated}, nil
}

func participant(agent *models.Agent) *commission.Participant {
	if agent == nil {
		return nil
	}
	result := &commission.Participant{AgentID: agent.ID, Status: agent.Status}
	if agent.LeaderID != nil {
		result.LeaderID = *agent.LeaderID
	}
	return result
}

func toPreviewSide(side commission.SideResult, agent *models.Agent, leaders map[uuid.UUID]*models.Agent) PreviewSide {
	result := PreviewSide{Side: side.Side, Amount: side.Amount, WorkedBy: side.WorkedBy, Entries: make([]PreviewEntry, 0, len(side.Entries))}
	if side.WorkedBy == commission.AgentBeneficiary && agent != nil {
		result.Agent = toAgentRef(agent)
		if agent.LeaderID != nil {
			result.Leader = toAgentRef(leaders[*agent.LeaderID])
		}
	}
	for _, entry := range side.Entries {
		beneficiary := Beneficiary{Type: entry.Beneficiary}
		if entry.AgentID != uuid.Nil {
			beneficiary.AgentID = &entry.AgentID
		}
		result.Entries = append(result.Entries, PreviewEntry{Kind: entry.Kind, Beneficiary: beneficiary, Amount: entry.Amount})
	}
	return result
}

func toAgentRef(agent *models.Agent) *AgentRef {
	if agent == nil {
		return nil
	}
	result := AgentRef{ID: agent.ID, AgentCode: agent.AgentCode}
	if agent.User != nil {
		result.Name = agent.User.Name
	}
	return &result
}

func propertyRef(p *models.Property) PropertyRef {
	return PropertyRef{ID: p.ID, Code: p.Code, Title: p.Title}
}

func detail(record *models.Sale) (*Detail, error) {
	var rates commission.Rates
	if err := json.Unmarshal(record.RatesSnapshot, &rates); err != nil {
		return nil, apperror.Internal(err)
	}
	entries := make([]Entry, 0, len(record.Entries))
	for _, entry := range record.Entries {
		entries = append(entries, Entry{
			ID: entry.ID, Side: entry.Side, Kind: entry.Kind, AgentID: entry.AgentID, Amount: entry.Amount, Status: entry.Status,
		})
	}
	return &Detail{
		ID: record.ID, Property: propertyRef(record.Property), PriceSnapshot: record.PriceSnapshot,
		GrossCommission: record.GrossCommission, RatesSnapshot: rates,
		ListingAgent: toAgentRef(record.ListingAgent), ClosingAgent: toAgentRef(record.ClosingAgent),
		ListingLeader: toAgentRef(record.ListingLeader), ClosingLeader: toAgentRef(record.ClosingLeader),
		SoldAt: record.SoldAt.Format(time.DateOnly), Entries: entries,
		CreatedBy: UserRef{ID: record.CreatedBy, Name: record.Creator.Name}, CreatedAt: record.CreatedAt.UTC(),
	}, nil
}

func mapError(err error) error {
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return apperror.NotFound("Listing")
	}
	if appErr, ok := apperror.As(err); ok {
		return appErr
	}
	return apperror.Internal(err)
}
