package validation

import (
	"net/http"
	"strings"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

// LeaderPlacement memvalidasi jalur bergabung dan ID leader untuk pendaftaran atau koreksi.
func LeaderPlacement(method models.JoinMethod, rawLeaderID *string) (*uuid.UUID, error) {
	leader := ""
	if rawLeaderID != nil {
		leader = strings.TrimSpace(*rawLeaderID)
	}
	switch method {
	case models.JoinGenerasiPertama:
		if leader == "" {
			return nil, nil
		}
	case models.JoinSponsoring, models.JoinDistribusi:
		id, err := uuid.Parse(leader)
		if err == nil && id != uuid.Nil {
			return &id, nil
		}
	}
	return nil, apperror.New(http.StatusUnprocessableEntity, apperror.CodeLeaderInvalid, "Pilihan jalur bergabung dan leader tidak valid")
}
