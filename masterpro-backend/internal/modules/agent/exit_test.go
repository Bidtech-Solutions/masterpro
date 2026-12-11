package agent

import (
	"testing"
	"time"

	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

func TestValidateExitDateUsesWIB(t *testing.T) {
	now := time.Date(2026, time.December, 9, 17, 0, 0, 0, time.UTC)
	for _, tc := range []struct {
		input string
		want  string
	}{
		{"", "2026-12-10"},
		{"2026-12-10", "2026-12-10"},
		{"2026-12-09", "2026-12-09"},
		{"2026-12-11", ""},
		{"2026-12-1", ""},
		{"2026-11-31", ""},
	} {
		got, err := validateExitDate(tc.input, now)
		if got != tc.want || (tc.want == "") != apperror.Is(err, apperror.CodeValidation) {
			t.Errorf("validateExitDate(%q) = %q, %v", tc.input, got, err)
		}
	}
}
