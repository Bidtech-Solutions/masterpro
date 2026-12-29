// Package imaging — pipeline foto unggahan (docs/PRD.md §10.6, PRP-19): validasi magic bytes,
// auto-orientasi EXIF, resize sisi terpanjang maks 2400 px, watermark MasterPro di tengah,
// encode WebP kualitas 82, buang metadata.
// Foto diolah satu per satu dan diperkecil sebelum diputar agar hemat memori.
//
// Status: foto properti SUDAH (webp.go). Avatar (crop persegi 512 px) BELUM.
// Library: github.com/disintegration/imaging (resize/orientasi/overlay),
// github.com/gen2brain/webp (decode + encode WebP tanpa cgo).
package imaging
