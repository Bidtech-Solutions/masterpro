package imaging

import (
	"bytes"
	_ "embed"
	"errors"
	"fmt"
	"image"
	"image/color"
	_ "image/jpeg" // dekoder JPEG untuk image.DecodeConfig dan imaging.Decode
	"image/png"
	"net/http"
	"sync"

	"github.com/disintegration/imaging"
	"github.com/gen2brain/webp" // encoder WebP tanpa cgo; juga mendaftarkan dekoder "webp"
)

// Parameter pipeline foto properti (docs/PRD.md §10.6).
const (
	// ContentType hasil olahan.
	ContentType = "image/webp"
	// MaxLongSide sisi terpanjang maksimum setelah resize.
	MaxLongSide = 2400
	// Quality kualitas encode WebP.
	Quality = 82
	// MaxPixels batas piksel sebelum decode, mencegah "bom dekompresi" menghabiskan memori.
	MaxPixels = 50_000_000
)

// Error yang dibedakan pemanggil untuk kode error per file (API.md §12.7).
var (
	ErrUnsupported = errors.New("format gambar tidak didukung")
	ErrTooLarge    = errors.New("dimensi gambar terlalu besar")
	ErrInvalid     = errors.New("gambar rusak atau tidak dapat dibaca")
)

// processMu mengolah satu foto pada satu waktu: foto 50 MP memakan ratusan MB saat decode,
// sedangkan memori container backend dibatasi (docker-compose.prod.yml).
var processMu sync.Mutex

// Result foto hasil olahan.
type Result struct {
	Data          []byte
	Width, Height int
}

// ProcessPropertyPhoto menjalankan pipeline foto properti: validasi magic bytes (JPEG, PNG, WebP),
// resize sisi terpanjang maks 2400 px (Lanczos), auto-orientasi EXIF, watermark MasterPro di
// tengah, lalu encode WebP kualitas 82. Encode ulang membuang seluruh metadata (EXIF/GPS).
func ProcessPropertyPhoto(data []byte) (*Result, error) {
	processMu.Lock()
	defer processMu.Unlock()

	switch http.DetectContentType(data) {
	case "image/jpeg", "image/png", "image/webp":
	default:
		return nil, ErrUnsupported
	}
	cfg, _, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || cfg.Width <= 0 || cfg.Height <= 0 {
		return nil, ErrInvalid
	}
	if int64(cfg.Width)*int64(cfg.Height) > MaxPixels {
		return nil, ErrTooLarge
	}
	img, err := imaging.Decode(bytes.NewReader(data))
	if err != nil {
		return nil, ErrInvalid
	}

	b := img.Bounds()
	if b.Dx() > MaxLongSide || b.Dy() > MaxLongSide {
		img = imaging.Fit(img, MaxLongSide, MaxLongSide, imaging.Lanczos)
	}
	out := Watermark(orient(img, jpegOrientation(data)))

	var buf bytes.Buffer
	if err := webp.Encode(&buf, out, webp.Options{Quality: Quality}); err != nil {
		return nil, fmt.Errorf("encode webp: %w", err)
	}
	ob := out.Bounds()
	return &Result{Data: buf.Bytes(), Width: ob.Dx(), Height: ob.Dy()}, nil
}

//go:embed watermark.png
var watermarkPNG []byte

// watermarkLogo logo putih MasterPro (salinan masterpro-web/public/brand/logo-white.png).
var watermarkLogo = mustDecodePNG(watermarkPNG)

func mustDecodePNG(data []byte) image.Image {
	img, err := png.Decode(bytes.NewReader(data))
	if err != nil {
		panic("imaging: watermark.png rusak: " + err.Error())
	}
	return img
}

// Tampilan watermark: logo putih transparan di tengah dengan bayangan tipis agar tetap terbaca
// di area foto yang terang (dinding putih, langit).
const (
	watermarkOpacity = 0.45
	shadowOpacity    = 0.22
	minWatermarkW    = 40
)

// Watermark menempelkan logo MasterPro di tengah foto. Lebar logo 30% lebar foto (45% untuk foto
// potret agar tidak terlalu kecil). Foto yang terlalu kecil dikembalikan tanpa watermark.
func Watermark(img image.Image) *image.NRGBA {
	b := img.Bounds()
	w, h := b.Dx(), b.Dy()
	logoW := w * 30 / 100
	if h > w {
		logoW = w * 45 / 100
	}
	if logoW < minWatermarkW {
		return imaging.Clone(img)
	}
	logo := imaging.Resize(watermarkLogo, logoW, 0, imaging.Lanczos)
	shadow := imaging.AdjustFunc(logo, func(c color.NRGBA) color.NRGBA {
		return color.NRGBA{A: c.A}
	})
	shadow = imaging.Blur(shadow, max(1, float64(logoW)/200))

	lb := logo.Bounds()
	pos := image.Pt(b.Min.X+(w-lb.Dx())/2, b.Min.Y+(h-lb.Dy())/2)
	offset := max(1, logoW/250)
	out := imaging.Overlay(img, shadow, pos.Add(image.Pt(offset, offset)), shadowOpacity)
	return imaging.Overlay(out, logo, pos, watermarkOpacity)
}
