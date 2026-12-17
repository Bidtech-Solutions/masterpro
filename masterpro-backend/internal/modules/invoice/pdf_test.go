package invoice

import (
	"bytes"
	"regexp"
	"strings"
	"testing"
	"time"

	"github.com/bidtech-solutions/masterpro/backend/internal/modules/payout"
)

func TestRenderPDFWrapsAcrossPages(t *testing.T) {
	detail := payout.Detail{
		Result: payout.Result{
			Kind:      "referral",
			Amount:    300_000,
			PaidAt:    "2026-12-09",
			CreatedAt: time.Date(2026, 12, 8, 20, 0, 0, 0, time.UTC),
			InvoiceNo: "20261209/001/0001/REFERRAL/MASTERPRO",
			Method:    "Transfer uji",
			Note:      "Rincian pembayaran\n\nPersetujuan dicatat.",
		},
		Items: make([]payout.Item, 52),
	}
	detail.Agent.Name = "José"
	for i := range detail.Items {
		item := &detail.Items[i]
		item.Property.Title = "Unit " + strings.Repeat("Batam", 40)
		item.Side, item.SoldAt, item.Amount = "listing", "2026-12-07", 75_000
	}

	data, err := renderPDF(detail)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.HasPrefix(data, []byte("%PDF-")) {
		t.Fatal("expected a PDF")
	}
	if !bytes.Contains(data, []byte(companyMapsURL)) {
		t.Fatal("expected the company address to link to Google Maps")
	}
	if pages := regexp.MustCompile(`/Type[[:space:]]+/Page\b`).FindAll(data, -1); len(pages) < 2 {
		t.Fatal("expected the invoice to span more than one page")
	}
	if formatted := rupiah(detail.Amount); formatted != "Rp 300.000" {
		t.Fatalf("unexpected amount %q", formatted)
	}
}

func TestInvoiceLabelsIncludeCodes(t *testing.T) {
	if got := recipientLabel("Budi", "AG-0002"); got != "Budi (AG-0002)" {
		t.Fatalf("penerima = %q", got)
	}
	if got := recipientLabel("Budi", ""); got != "Budi" {
		t.Fatalf("penerima tanpa kode = %q", got)
	}
	if got := propertyLabel("MP-000012", "Rumah Uji"); got != "MP-000012 — Rumah Uji" {
		t.Fatalf("properti = %q", got)
	}
}
