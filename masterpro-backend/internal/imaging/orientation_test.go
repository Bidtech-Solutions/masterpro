package imaging

import (
	"bytes"
	"encoding/binary"
	"image"
	"image/color"
	"image/jpeg"
	"testing"

	"github.com/gen2brain/webp"
)

// withExif menyisipkan segmen APP1 berisi tag Orientation (dan teks penanda) setelah SOI.
func withExif(jpg []byte, order binary.AppendByteOrder, orientation uint16) []byte {
	tiff := []byte("MM")
	if order == binary.AppendByteOrder(binary.LittleEndian) {
		tiff = []byte("II")
	}
	tiff = order.AppendUint16(tiff, 42)
	tiff = order.AppendUint32(tiff, 8)
	tiff = order.AppendUint16(tiff, 1)
	tiff = order.AppendUint16(tiff, 0x0112)
	tiff = order.AppendUint16(tiff, 3)
	tiff = order.AppendUint32(tiff, 1)
	tiff = order.AppendUint16(tiff, orientation)
	tiff = append(tiff, 0, 0, 0, 0, 0, 0)
	seg := append([]byte("Exif\x00\x00"), tiff...)
	seg = append(seg, "LOKASI-GPS-RAHASIA"...)
	out := append([]byte{}, jpg[:2]...)
	out = append(out, 0xFF, 0xE1)
	out = binary.BigEndian.AppendUint16(out, uint16(len(seg)+2))
	out = append(out, seg...)
	return append(out, jpg[2:]...)
}

func TestProcessPropertyPhoto_AppliesOrientationAndDropsExif(t *testing.T) {
	// Kiri merah, kanan biru, 800x600.
	src := image.NewRGBA(image.Rect(0, 0, 800, 600))
	for y := range 600 {
		for x := range 800 {
			c := color.RGBA{R: 255, A: 255}
			if x >= 400 {
				c = color.RGBA{B: 255, A: 255}
			}
			src.Set(x, y, c)
		}
	}
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, src, nil); err != nil {
		t.Fatal(err)
	}
	for _, order := range []binary.AppendByteOrder{binary.BigEndian, binary.LittleEndian} {
		// Orientation 6: foto harus diputar 90° searah jarum jam → sisi kiri menjadi atas.
		res, err := ProcessPropertyPhoto(withExif(buf.Bytes(), order, 6))
		if err != nil {
			t.Fatal(err)
		}
		if res.Width != 600 || res.Height != 800 {
			t.Fatalf("ukuran = %dx%d, want 600x800", res.Width, res.Height)
		}
		if bytes.Contains(res.Data, []byte("RAHASIA")) {
			t.Error("isi EXIF masih ada di hasil")
		}
		out, err := webp.Decode(bytes.NewReader(res.Data))
		if err != nil {
			t.Fatal(err)
		}
		if r, _, b, _ := out.At(300, 40).RGBA(); r < b {
			t.Error("bagian atas seharusnya merah")
		}
		if r, _, b, _ := out.At(300, 760).RGBA(); b < r {
			t.Error("bagian bawah seharusnya biru")
		}
	}
}

func TestJPEGOrientation_InvalidInputIsSafe(t *testing.T) {
	valid := withExif(encodeJPEG(t, 8, 8), binary.LittleEndian, 8)
	if got := jpegOrientation(valid); got != 8 {
		t.Fatalf("orientation = %d, want 8", got)
	}
	// Data terpotong di posisi mana pun tidak boleh panic.
	for i := range valid {
		_ = jpegOrientation(valid[:i])
	}
	for i := range 70 {
		broken := bytes.Clone(valid)
		broken[i] = 0xFF
		_ = jpegOrientation(broken)
	}
	if got := jpegOrientation(withExif(encodeJPEG(t, 8, 8), binary.BigEndian, 99)); got != 1 {
		t.Errorf("nilai tidak sah = %d, want 1", got)
	}
}
