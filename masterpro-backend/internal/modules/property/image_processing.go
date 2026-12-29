package property

import (
	"errors"
	"io"
	"log/slog"
	"math"
	"mime/multipart"

	"github.com/bidtech-solutions/masterpro/backend/internal/imaging"
)

// maxImageFileBytes batas ukuran satu file unggahan (API.md §12.7).
const maxImageFileBytes = 10 * 1024 * 1024

func readUpload(fh *multipart.FileHeader) ([]byte, error) {
	f, err := fh.Open()
	if err != nil {
		return nil, err
	}
	defer f.Close()
	return io.ReadAll(io.LimitReader(f, maxImageFileBytes+1))
}

// imageFailure memetakan error pipeline foto ke item `failed` (API.md §12.7).
func imageFailure(filename string, err error) FailedUploadItem {
	item := FailedUploadItem{Filename: filename}
	switch {
	case errors.Is(err, imaging.ErrUnsupported):
		item.Code, item.Message = "UNSUPPORTED_MEDIA_TYPE", "Format harus JPG, PNG, atau WebP"
	case errors.Is(err, imaging.ErrTooLarge):
		item.Code, item.Message = "IMAGE_TOO_LARGE", "Resolusi foto terlalu besar (maksimal 50 megapiksel)"
	case errors.Is(err, imaging.ErrInvalid):
		item.Code, item.Message = "INVALID_IMAGE", "Foto rusak atau tidak dapat dibaca"
	default:
		slog.Error("gagal mengolah foto properti", "error", err)
		item.Code, item.Message = "PROCESSING_FAILED", "Foto gagal diolah, coba lagi"
	}
	return item
}

func clampInt32(n int) int32 {
	return int32(min(max(n, 0), math.MaxInt32)) //nolint:gosec // sudah dibatasi
}
