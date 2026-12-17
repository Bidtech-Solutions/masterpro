package invoice

import (
	"strings"
	"time"

	"github.com/signintech/gopdf"
	"golang.org/x/image/font/gofont/gobold"
	"golang.org/x/image/font/gofont/goregular"
	"golang.org/x/text/language"
	"golang.org/x/text/message"

	"github.com/bidtech-solutions/masterpro/backend/internal/modules/payout"
)

const (
	pageMargin     = 48
	companyName    = "PT Persada Properti Indonesia (Masterpro)"
	companyAddress = "Kompleks Ruko KBC Tunas Batam Centre A5 No. 3, Kel. Belian, Kec. Batam Kota, Kota Batam, Kepulauan Riau"
	companyMapsURL = "https://maps.google.com/?q=Kompleks+Ruko+KBC+Tunas+Batam+Centre+A5+No.+3,+Belian,+Batam+Kota,+Batam"
)

var (
	rupiahFormat = message.NewPrinter(language.Indonesian)
	invoiceWIB   = time.FixedZone("WIB", 7*60*60)
)

func renderPDF(detail payout.Detail) ([]byte, error) {
	pdf := &gopdf.GoPdf{}
	pdf.Start(gopdf.Config{PageSize: *gopdf.PageSizeA4})
	if err := pdf.AddTTFFontData("regular", goregular.TTF); err != nil {
		return nil, err
	}
	if err := pdf.AddTTFFontData("bold", gobold.TTF); err != nil {
		return nil, err
	}
	pdf.AddPage()
	pdf.SetFillColor(13, 43, 107)
	pdf.RectFromUpperLeftWithStyle(0, 0, gopdf.PageSizeA4.W, 8, "F")
	pdf.SetTextColor(13, 43, 107)
	doc := pdfPage{pdf: pdf, y: pageMargin}
	doc.text("Invoice Komisi", "bold", 24)
	doc.text(detail.InvoiceNo, "bold", 11)
	pdf.SetTextColor(37, 48, 73)
	doc.y += 14
	doc.text(companyName, "bold", 14)
	addressY := doc.y
	doc.text(companyAddress, "regular", 11)
	pdf.AddExternalLink(companyMapsURL, pageMargin, addressY, gopdf.PageSizeA4.W-2*pageMargin, doc.y-addressY)
	doc.y += 14
	doc.row("Penerima", recipientLabel(detail.Agent.Name, detail.Agent.AgentCode))
	doc.row("Jenis komisi", commissionLabel(detail.Kind))
	doc.row("Tanggal terbit", detail.CreatedAt.In(invoiceWIB).Format("02/01/2006")+" (WIB)")
	doc.row("Tanggal pembayaran", dateLabel(detail.PaidAt))
	doc.row("Metode pembayaran", detail.Method)

	doc.y += 16
	doc.text("Rincian pembayaran", "bold", 14)
	if detail.Kind == "sharing" {
		doc.row("Penarikan sharing profit", rupiah(detail.Amount))
		doc.row("Omset yang digunakan", rupiah(detail.OmsetReduction))
	}
	for _, item := range detail.Items {
		doc.y += 8
		doc.text(propertyLabel(item.Property.Code, item.Property.Title), "bold", 11)
		doc.text("Sisi "+item.Side+" · Terjual "+dateLabel(item.SoldAt)+" · "+rupiah(item.Amount), "regular", 11)
	}

	doc.y += 16
	doc.styledRow("Total pembayaran", rupiah(detail.Amount), "bold", 15)
	if detail.Note != "" {
		doc.y += 14
		doc.text("Catatan", "bold", 11)
		doc.text(detail.Note, "regular", 11)
	}
	if doc.err != nil {
		return nil, doc.err
	}
	return pdf.GetBytesPdfReturnErr()
}

type pdfPage struct {
	pdf *gopdf.GoPdf
	y   float64
	err error
}

func (p *pdfPage) text(text, font string, size float64) {
	if p.err != nil || strings.TrimSpace(text) == "" {
		return
	}
	if p.err = p.pdf.SetFont(font, "", size); p.err != nil {
		return
	}
	width := gopdf.PageSizeA4.W - 2*pageMargin
	lineHeight := size + 6
	lines, err := p.pdf.SplitTextWithWordWrap(strings.ReplaceAll(text, "\r", ""), width)
	if err != nil {
		p.err = err
		return
	}
	for _, line := range lines {
		if p.y+lineHeight > gopdf.PageSizeA4.H-pageMargin {
			p.pdf.AddPage()
			p.y = pageMargin
		}
		p.pdf.SetXY(pageMargin, p.y)
		if p.err = p.pdf.Cell(&gopdf.Rect{W: width, H: lineHeight}, line); p.err != nil {
			return
		}
		p.y += lineHeight
	}
}

// labelWidth adalah lebar kolom label agar nilai pada baris data sejajar.
const labelWidth = 170

// row menulis pasangan label–nilai sejajar dengan huruf biasa.
func (p *pdfPage) row(label, value string) {
	p.styledRow(label, value, "regular", 11)
}

// styledRow menulis label di kolom kiri dan nilai (dengan pembungkusan baris) di kolom kanan.
func (p *pdfPage) styledRow(label, value, font string, size float64) {
	if p.err != nil || strings.TrimSpace(value) == "" {
		return
	}
	if p.err = p.pdf.SetFont(font, "", size); p.err != nil {
		return
	}
	lineHeight := size + 6
	valueWidth := gopdf.PageSizeA4.W - 2*pageMargin - labelWidth
	lines, err := p.pdf.SplitTextWithWordWrap(strings.ReplaceAll(value, "\r", ""), valueWidth)
	if err != nil {
		p.err = err
		return
	}
	for i, line := range lines {
		if p.y+lineHeight > gopdf.PageSizeA4.H-pageMargin {
			p.pdf.AddPage()
			p.y = pageMargin
		}
		if i == 0 {
			p.pdf.SetXY(pageMargin, p.y)
			if p.err = p.pdf.Cell(&gopdf.Rect{W: labelWidth, H: lineHeight}, label); p.err != nil {
				return
			}
		}
		p.pdf.SetXY(pageMargin+labelWidth, p.y)
		if p.err = p.pdf.Cell(&gopdf.Rect{W: valueWidth, H: lineHeight}, line); p.err != nil {
			return
		}
		p.y += lineHeight
	}
}

func recipientLabel(name, code string) string {
	if code == "" {
		return name
	}
	return name + " (" + code + ")"
}

func propertyLabel(code, title string) string {
	if code == "" {
		return title
	}
	return code + " — " + title
}

func rupiah(amount int64) string {
	return rupiahFormat.Sprintf("Rp %d", amount)
}

func dateLabel(value string) string {
	date, err := time.Parse(time.DateOnly, value)
	if err != nil {
		return value
	}
	return date.Format("02/01/2006")
}

func commissionLabel(kind string) string {
	switch kind {
	case "listing":
		return "Listing"
	case "closing":
		return "Closing"
	case "referral":
		return "Referral"
	case "sharing":
		return "Sharing profit"
	default:
		return kind
	}
}
