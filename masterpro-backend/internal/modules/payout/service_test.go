package payout

import (
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

// now = 10 Des 2026 01.00 WIB (masih 9 Des di UTC): batas "masa depan" memakai tanggal WIB.
var testNow = time.Date(2026, 12, 9, 18, 0, 0, 0, time.UTC)

func validRequest() CreateRequest {
	return CreateRequest{
		AgentID:  uuid.NewString(),
		Kind:     "closing",
		EntryIDs: []string{uuid.NewString()},
		PaidAt:   "2026-12-09",
		Method:   "Transfer BCA",
	}
}

func amount(v int64) *int64 { return &v }

func TestPrepareAcceptsValidRequests(t *testing.T) {
	entries := validRequest()
	first, second := uuid.New(), uuid.New()
	entries.EntryIDs = []string{second.String(), first.String()}
	entries.Method, entries.Note = "  Transfer BCA  ", "  lunas  "
	input, err := prepare(entries, testNow)
	if err != nil {
		t.Fatal(err)
	}
	if input.Method != "Transfer BCA" || input.Note != "lunas" {
		t.Fatalf("metode/catatan harus dirapikan: %+v", input)
	}
	if len(input.EntryIDs) != 2 || input.EntryIDs[0].String() > input.EntryIDs[1].String() {
		t.Fatalf("entri harus diurutkan agar hash idempotensi stabil: %v", input.EntryIDs)
	}

	sharing := validRequest()
	sharing.Kind, sharing.EntryIDs, sharing.Amount = "sharing", nil, amount(100_000)
	sharing.PaidAt = "2026-12-10" // hari ini di WIB
	input, err = prepare(sharing, testNow)
	if err != nil {
		t.Fatal(err)
	}
	if input.Amount != 100_000 || input.EntryIDs != nil {
		t.Fatalf("sharing memakai nominal, bukan entri: %+v", input)
	}
}

func TestPrepareRejectsInvalidRequests(t *testing.T) {
	cases := []struct {
		name   string
		field  string
		change func(*CreateRequest)
	}{
		{"agen kosong", "agent_id", func(r *CreateRequest) { r.AgentID = "" }},
		{"jenis tidak dikenal", "kind", func(r *CreateRequest) { r.Kind = "bonus" }},
		{"tanggal salah format", "paid_at", func(r *CreateRequest) { r.PaidAt = "9/12/2026" }},
		{"tanggal masa depan (WIB)", "paid_at", func(r *CreateRequest) { r.PaidAt = "2026-12-11" }},
		{"metode kosong", "method", func(r *CreateRequest) { r.Method = "   " }},
		{"metode terlalu panjang", "method", func(r *CreateRequest) { r.Method = string(make([]rune, 41)) }},
		{"catatan terlalu panjang", "note", func(r *CreateRequest) { r.Note = string(make([]rune, 501)) }},
		{"tanpa entri", "entry_ids", func(r *CreateRequest) { r.EntryIDs = nil }},
		{"entri tidak valid", "entry_ids", func(r *CreateRequest) { r.EntryIDs = []string{"bukan-uuid"} }},
		{"entri ganda", "entry_ids", func(r *CreateRequest) { r.EntryIDs = []string{r.EntryIDs[0], r.EntryIDs[0]} }},
		{"nominal pada jenis entri", "amount", func(r *CreateRequest) { r.Amount = amount(1_000) }},
		{"sharing dengan entri", "entry_ids", func(r *CreateRequest) { r.Kind, r.Amount = "sharing", amount(1_000) }},
		{"sharing tanpa nominal", "amount", func(r *CreateRequest) { r.Kind, r.EntryIDs = "sharing", nil }},
		{"sharing nominal nol", "amount", func(r *CreateRequest) { r.Kind, r.EntryIDs, r.Amount = "sharing", nil, amount(0) }},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			req := validRequest()
			tc.change(&req)
			_, err := prepare(req, testNow)
			appErr, ok := apperror.As(err)
			if !ok || appErr.Code != apperror.CodeValidation || len(appErr.Details) != 1 || appErr.Details[0].Field != tc.field {
				t.Fatalf("ingin galat validasi pada %q, dapat %v", tc.field, err)
			}
		})
	}
}
