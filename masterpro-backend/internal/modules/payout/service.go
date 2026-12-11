package payout

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
)

var wib = time.FixedZone("WIB", 7*60*60)

type Service struct{ repo *Repository }

func NewService(repo *Repository) *Service { return &Service{repo: repo} }

func validKind(kind string) bool {
	switch kind {
	case "listing", "closing", "referral", "sharing":
		return true
	default:
		return false
	}
}

func invalid(field, message string) error {
	return apperror.Validation(apperror.FieldError{Field: field, Code: "invalid", Message: message})
}

func parseDate(value string) (time.Time, error) {
	return time.Parse(time.DateOnly, value)
}

func prepare(req CreateRequest, now time.Time) (createInput, error) {
	agentID, err := uuid.Parse(req.AgentID)
	if err != nil || agentID == uuid.Nil {
		return createInput{}, invalid("agent_id", "Pilih agen yang valid")
	}
	if !validKind(req.Kind) {
		return createInput{}, invalid("kind", "Pilih jenis komisi yang valid")
	}
	paidAt, err := parseDate(req.PaidAt)
	if err != nil || paidAt.Year() < 1 || paidAt.Format(time.DateOnly) != req.PaidAt ||
		req.PaidAt > now.In(wib).Format(time.DateOnly) {
		return createInput{}, invalid("paid_at", "Masukkan tanggal pembayaran yang valid dan tidak di masa depan")
	}
	method, note := strings.TrimSpace(req.Method), strings.TrimSpace(req.Note)
	if method == "" || utf8.RuneCountInString(method) > 40 {
		return createInput{}, invalid("method", "Metode pembayaran wajib diisi, maksimal 40 karakter")
	}
	if utf8.RuneCountInString(note) > 500 {
		return createInput{}, invalid("note", "Catatan maksimal 500 karakter")
	}

	input := createInput{AgentID: agentID, Kind: req.Kind, PaidAt: paidAt, Method: method, Note: note}
	if req.Kind == "sharing" {
		if req.EntryIDs != nil {
			return createInput{}, invalid("entry_ids", "Pembayaran sharing menggunakan nominal")
		}
		if req.Amount == nil || *req.Amount <= 0 {
			return createInput{}, invalid("amount", "Masukkan nominal rupiah lebih dari nol")
		}
		input.Amount = *req.Amount
		return input, nil
	}
	if req.Amount != nil {
		return createInput{}, invalid("amount", "Pembayaran ini ditentukan dari entri yang dipilih")
	}
	if len(req.EntryIDs) == 0 {
		return createInput{}, invalid("entry_ids", "Pilih minimal satu entri komisi")
	}
	ids := make(map[uuid.UUID]struct{}, len(req.EntryIDs))
	for _, value := range req.EntryIDs {
		id, err := uuid.Parse(value)
		if err != nil || id == uuid.Nil {
			return createInput{}, invalid("entry_ids", "Ada ID entri komisi yang tidak valid")
		}
		if _, repeated := ids[id]; repeated {
			return createInput{}, invalid("entry_ids", "Entri komisi harus unik")
		}
		ids[id] = struct{}{}
		input.EntryIDs = append(input.EntryIDs, id)
	}
	slices.SortFunc(input.EntryIDs, func(a, b uuid.UUID) int { return strings.Compare(a.String(), b.String()) })
	return input, nil
}

func (s *Service) Create(ctx context.Context, actor uuid.UUID, key string, req CreateRequest) (Result, error) {
	now := time.Now().UTC()
	input, err := prepare(req, now)
	if err != nil {
		return Result{}, err
	}
	id := uuid.New()
	var hash []byte
	if key != "" {
		id, err = uuid.Parse(key)
		if err != nil || id == uuid.Nil {
			return Result{}, invalid("Idempotency-Key", "Kunci pencatatan harus berupa UUID")
		}
		encoded, err := json.Marshal(input)
		if err != nil {
			return Result{}, err
		}
		digest := sha256.Sum256(encoded)
		hash = digest[:]
	}
	return s.repo.Create(ctx, input, models.Payout{
		ID: id, AgentID: input.AgentID, Kind: input.Kind, PaidAt: input.PaidAt,
		Method: input.Method, Note: input.Note, CreatedBy: actor, CreatedAt: now, RequestHash: hash,
	})
}

func (s *Service) List(ctx context.Context, principal middleware.Principal, agentID, kind, from, to string, page pagination.Params) ([]Result, pagination.Meta, error) {
	filter, err := readScope(principal)
	if err != nil {
		return nil, pagination.Meta{}, err
	}
	if agentID != "" {
		if !principal.IsAdmin() {
			return nil, pagination.Meta{}, apperror.Forbidden()
		}
		id, err := uuid.Parse(agentID)
		if err != nil || id == uuid.Nil {
			return nil, pagination.Meta{}, invalid("agent_id", "Pilih agen yang valid")
		}
		filter.AgentID = &id
	}
	if kind != "" && !validKind(kind) {
		return nil, pagination.Meta{}, invalid("kind", "Pilih jenis komisi yang valid")
	}
	for _, field := range []struct{ key, day string }{{"from", from}, {"to", to}} {
		if field.day != "" {
			day, err := parseDate(field.day)
			if err != nil || day.Year() < 1 || day.Format(time.DateOnly) != field.day {
				return nil, pagination.Meta{}, invalid(field.key, "Gunakan format tanggal YYYY-MM-DD")
			}
		}
	}
	if from != "" && to != "" && from > to {
		return nil, pagination.Meta{}, invalid("to", "Tanggal akhir harus sama atau setelah tanggal awal")
	}
	filter.Kind, filter.From, filter.To = kind, from, to
	return s.repo.List(ctx, filter, page)
}

func (s *Service) Detail(ctx context.Context, principal middleware.Principal, id uuid.UUID) (Detail, error) {
	filter, err := readScope(principal)
	if err != nil {
		return Detail{}, err
	}
	return s.repo.Detail(ctx, filter, id)
}

func readScope(principal middleware.Principal) (listFilter, error) {
	switch principal.Role {
	case models.RoleAdmin:
		return listFilter{}, nil
	case models.RoleAgent:
		return listFilter{UserID: &principal.UserID}, nil
	default:
		return listFilter{}, apperror.Forbidden()
	}
}
