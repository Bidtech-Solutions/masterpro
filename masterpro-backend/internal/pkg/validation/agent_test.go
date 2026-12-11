package validation

import (
	"testing"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

func TestLeaderPlacement(t *testing.T) {
	leader := uuid.NewString()
	malformed := "unknown"
	for _, test := range []struct {
		name   string
		method models.JoinMethod
		leader *string
		valid  bool
	}{
		{name: "sponsor", method: models.JoinSponsoring, leader: &leader, valid: true},
		{name: "distribution", method: models.JoinDistribusi, leader: &leader, valid: true},
		{name: "company", method: models.JoinGenerasiPertama, valid: true},
		{name: "missing sponsor", method: models.JoinSponsoring},
		{name: "invalid leader", method: models.JoinDistribusi, leader: &malformed},
		{name: "leader with first generation", method: models.JoinGenerasiPertama, leader: &leader},
		{name: "missing join method"},
	} {
		t.Run(test.name, func(t *testing.T) {
			id, err := LeaderPlacement(test.method, test.leader)
			if !test.valid {
				if !apperror.Is(err, apperror.CodeLeaderInvalid) {
					t.Fatalf("expected invalid leader, got %v", err)
				}
				return
			}
			if err != nil || (test.leader == nil && id != nil) || (test.leader != nil && (id == nil || id.String() != *test.leader)) {
				t.Fatalf("unexpected leader result: %v, %v", id, err)
			}
		})
	}
}
