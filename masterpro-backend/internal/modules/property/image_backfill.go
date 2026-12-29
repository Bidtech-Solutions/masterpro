package property

import (
	"context"
	"fmt"
	"log/slog"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/imaging"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
)

// PhotoStore operasi storage yang dibutuhkan backfill (dipenuhi *storage.Client).
type PhotoStore interface {
	Get(ctx context.Context, key string) ([]byte, error)
	Put(ctx context.Context, key, contentType string, data []byte) error
	Delete(ctx context.Context, key string) error
}

// PhotoBackfillRepository akses data foto yang belum diberi watermark.
type PhotoBackfillRepository interface {
	ListUnwatermarked(ctx context.Context) ([]models.PropertyImage, error)
	// ReplaceObject mengganti objek foto; false bila foto sudah dihapus atau diproses pihak lain.
	ReplaceObject(ctx context.Context, oldKey string, img models.PropertyImage) (bool, error)
}

// PhotoBackfillResult ringkasan hasil backfill.
type PhotoBackfillResult struct {
	Total, Done, Skipped, Failed int
}

// BackfillWatermarks memberi watermark ke foto lama (PRP-19). Aman dijalankan ulang: foto yang
// sudah selesai dilewati. Objek asli baru dihapus setelah penggantinya tersimpan dan tercatat di DB;
// foto yang gagal dibiarkan apa adanya.
func BackfillWatermarks(ctx context.Context, repo PhotoBackfillRepository, store PhotoStore, dryRun bool) (PhotoBackfillResult, error) {
	images, err := repo.ListUnwatermarked(ctx)
	if err != nil {
		return PhotoBackfillResult{}, fmt.Errorf("daftar foto: %w", err)
	}
	res := PhotoBackfillResult{Total: len(images)}
	if dryRun {
		return res, nil
	}
	for _, img := range images {
		if err := ctx.Err(); err != nil {
			return res, err
		}
		replaced, err := backfillOne(ctx, repo, store, img)
		switch {
		case err != nil:
			res.Failed++
			slog.Error("foto gagal diberi watermark", "image_id", img.ID, "key", img.ObjectKey, "error", err)
		case replaced:
			res.Done++
		default:
			res.Skipped++
		}
	}
	return res, nil
}

func backfillOne(ctx context.Context, repo PhotoBackfillRepository, store PhotoStore, img models.PropertyImage) (bool, error) {
	oldKey := img.ObjectKey
	data, err := store.Get(ctx, oldKey)
	if err != nil {
		return false, err
	}
	photo, err := imaging.ProcessPropertyPhoto(data)
	if err != nil {
		return false, err
	}
	// Kunci baru wajib: objek di-cache browser sebagai immutable selama satu tahun.
	img.ObjectKey = fmt.Sprintf("properties/%s/%s.webp", img.PropertyID, uuid.New())
	img.Width, img.Height = clampInt32(photo.Width), clampInt32(photo.Height)
	img.SizeBytes = clampInt32(len(photo.Data))
	if err := store.Put(ctx, img.ObjectKey, imaging.ContentType, photo.Data); err != nil {
		return false, err
	}
	replaced, err := repo.ReplaceObject(ctx, oldKey, img)
	if err != nil {
		// Hasil commit tidak pasti: jangan hapus objek mana pun.
		return false, fmt.Errorf("simpan ke database (objek baru %s): %w", img.ObjectKey, err)
	}
	obsolete := oldKey
	if !replaced {
		obsolete = img.ObjectKey
	}
	if err := store.Delete(ctx, obsolete); err != nil {
		slog.Warn("objek foto lama belum terhapus", "key", obsolete, "error", err)
	}
	return replaced, nil
}

type gormPhotoBackfillRepository struct{ db *gorm.DB }

// NewPhotoBackfillRepository implementasi GORM.
func NewPhotoBackfillRepository(db *gorm.DB) PhotoBackfillRepository {
	return &gormPhotoBackfillRepository{db: db}
}

func (r *gormPhotoBackfillRepository) ListUnwatermarked(ctx context.Context) ([]models.PropertyImage, error) {
	var images []models.PropertyImage
	err := r.db.WithContext(ctx).Where("NOT watermarked").Order("property_id, sort_order").Find(&images).Error
	return images, err
}

func (r *gormPhotoBackfillRepository) ReplaceObject(ctx context.Context, oldKey string, img models.PropertyImage) (bool, error) {
	tx := r.db.WithContext(ctx).Model(&models.PropertyImage{}).
		Where("id = ? AND object_key = ? AND NOT watermarked", img.ID, oldKey).
		Updates(map[string]any{
			"object_key": img.ObjectKey, "width": img.Width, "height": img.Height,
			"size_bytes": img.SizeBytes, "watermarked": true,
		})
	return tx.RowsAffected > 0, tx.Error
}
