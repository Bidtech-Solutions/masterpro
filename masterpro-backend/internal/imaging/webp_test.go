package imaging

import (
	"bytes"
	"encoding/binary"
	"errors"
	"hash/crc32"
	"image"
	"image/color"
	"image/jpeg"
	"image/png"
	"net/http"
	"os"
	"testing"
)

func encodeJPEG(t *testing.T, w, h int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			img.Set(x, y, color.RGBA{R: uint8(x), G: uint8(y), B: 120, A: 255})
		}
	}
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: 90}); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func TestProcessPropertyPhoto_ResizesAndEncodesWebP(t *testing.T) {
	res, err := ProcessPropertyPhoto(encodeJPEG(t, 4000, 1000))
	if err != nil {
		t.Fatal(err)
	}
	if res.Width != 2400 || res.Height != 600 {
		t.Errorf("ukuran = %dx%d, want 2400x600", res.Width, res.Height)
	}
	if ct := http.DetectContentType(res.Data); ct != ContentType {
		t.Errorf("content type = %s", ct)
	}
	if bytes.Contains(res.Data, []byte("EXIF")) {
		t.Error("metadata EXIF harus dibuang")
	}
}

func TestProcessPropertyPhoto_KeepsSmallPhotoSize(t *testing.T) {
	res, err := ProcessPropertyPhoto(encodeJPEG(t, 800, 600))
	if err != nil {
		t.Fatal(err)
	}
	if res.Width != 800 || res.Height != 600 {
		t.Errorf("foto kecil tidak boleh diperbesar: %dx%d", res.Width, res.Height)
	}
}

func TestProcessPropertyPhoto_AcceptsDemoWebP(t *testing.T) {
	data, err := os.ReadFile("../../cmd/seed/demo/rumah-tiban.webp")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := ProcessPropertyPhoto(data); err != nil {
		t.Fatal(err)
	}
}

func TestProcessPropertyPhoto_Rejects(t *testing.T) {
	if _, err := ProcessPropertyPhoto([]byte("bukan gambar, cuma teks biasa")); !errors.Is(err, ErrUnsupported) {
		t.Errorf("teks: %v", err)
	}
	// HEIC/format lain yang diganti ekstensi tetap ditolak lewat magic bytes.
	if _, err := ProcessPropertyPhoto([]byte("\x00\x00\x00\x18ftypheic")); !errors.Is(err, ErrUnsupported) {
		t.Errorf("heic: %v", err)
	}
	// Header PNG mengaku 20000x20000 px: ditolak sebelum decode penuh.
	var buf bytes.Buffer
	if err := png.Encode(&buf, image.NewGray(image.Rect(0, 0, 1, 1))); err != nil {
		t.Fatal(err)
	}
	huge := buf.Bytes()
	binary.BigEndian.PutUint32(huge[16:], 20000)
	binary.BigEndian.PutUint32(huge[20:], 20000)
	binary.BigEndian.PutUint32(huge[29:], crc32.ChecksumIEEE(huge[12:29]))
	if _, err := ProcessPropertyPhoto(huge); !errors.Is(err, ErrTooLarge) {
		t.Errorf("raksasa: %v", err)
	}
	// JPEG terpotong.
	if _, err := ProcessPropertyPhoto(encodeJPEG(t, 100, 100)[:40]); !errors.Is(err, ErrInvalid) {
		t.Errorf("rusak: %v", err)
	}
}

func TestWatermark_ChangesCenterNotCorner(t *testing.T) {
	src := image.NewNRGBA(image.Rect(0, 0, 1000, 600))
	for i := range src.Pix {
		src.Pix[i] = 60
	}
	out := Watermark(src)
	if out.Bounds() != src.Bounds() {
		t.Fatalf("ukuran berubah: %v", out.Bounds())
	}
	if out.NRGBAAt(2, 2) != src.NRGBAAt(2, 2) {
		t.Error("pojok foto tidak boleh terkena watermark")
	}
	changed := false
	for x := 350; x < 650 && !changed; x++ {
		changed = out.NRGBAAt(x, 300) != src.NRGBAAt(x, 300)
	}
	if !changed {
		t.Error("tengah foto seharusnya terkena watermark")
	}
	// Foto sangat kecil dibiarkan tanpa watermark.
	tiny := image.NewNRGBA(image.Rect(0, 0, 60, 60))
	if Watermark(tiny).Bounds() != tiny.Bounds() {
		t.Error("foto kecil tidak boleh berubah ukuran")
	}
}
