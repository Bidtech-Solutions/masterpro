package invoice

import (
	"context"
	"strings"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/payout"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

type payoutReader interface {
	Detail(context.Context, middleware.Principal, uuid.UUID) (payout.Detail, error)
}

type Service struct {
	payouts        payoutReader
	companyName    string
	companyAddress string
}

func NewService(payouts payoutReader, companyName, companyAddress string) *Service {
	if companyName == "" {
		companyName = "MasterPro Real Estate"
	}
	return &Service{payouts: payouts, companyName: companyName, companyAddress: companyAddress}
}

func (s *Service) PDF(ctx context.Context, principal middleware.Principal, id uuid.UUID) (data []byte, filename string, err error) {
	detail, err := s.payouts.Detail(ctx, principal, id)
	if err != nil {
		return nil, "", err
	}
	data, err = renderPDF(detail, s.companyName, s.companyAddress)
	if err != nil {
		return nil, "", apperror.Internal(err)
	}
	return data, strings.ReplaceAll(detail.InvoiceNo, "/", "-") + ".pdf", nil
}
