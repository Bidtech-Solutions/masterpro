package leader

import (
	"context"
	"strings"
	"testing"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

func TestCorrectRejectsInvalidRequestBeforeReadingDatabase(t *testing.T) {
	agentID := uuid.New()
	self := agentID.String()
	service := NewService(nil, nil)
	tests := []struct {
		name string
		req  CorrectionRequest
		want string
	}{
		{
			name: "confirmation required",
			req:  CorrectionRequest{JoinMethod: models.JoinGenerasiPertama, Reason: "Koreksi"},
			want: apperror.CodeConfirmationRequired,
		},
		{
			name: "agent cannot lead self",
			req:  CorrectionRequest{JoinMethod: models.JoinSponsoring, LeaderID: &self, Reason: "Koreksi", Confirm: true},
			want: apperror.CodeLeaderInvalid,
		},
		{
			name: "reason must have at least three characters after trimming",
			req:  CorrectionRequest{JoinMethod: models.JoinGenerasiPertama, Reason: "   a   ", Confirm: true},
			want: apperror.CodeValidation,
		},
		{
			name: "reason must have at most 255 characters",
			req:  CorrectionRequest{JoinMethod: models.JoinGenerasiPertama, Reason: strings.Repeat("é", 256), Confirm: true},
			want: apperror.CodeValidation,
		},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			_, err := service.Correct(context.Background(), agentID, uuid.New(), tc.req)
			if !apperror.Is(err, tc.want) {
				t.Fatalf("wanted %s, got %v", tc.want, err)
			}
		})
	}
}
