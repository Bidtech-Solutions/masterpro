package app

import (
	"bytes"
	"context"
	"fmt"
	"os/signal"
	"syscall"

	"github.com/bidtech-solutions/masterpro/backend/internal/config"
	"github.com/bidtech-solutions/masterpro/backend/internal/database"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/property"
	"github.com/bidtech-solutions/masterpro/backend/internal/storage"
)

// photoStore menyesuaikan storage.Client dengan property.PhotoStore.
type photoStore struct{ *storage.Client }

func (s photoStore) Put(ctx context.Context, key, contentType string, data []byte) error {
	return s.Client.Put(ctx, key, contentType, bytes.NewReader(data), int64(len(data)))
}

// WatermarkPhotos memberi watermark ke foto properti lama (subcommand `watermark-photos`, PRD §17.5).
func WatermarkPhotos(cfg config.Config, dryRun bool) error {
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	db, err := database.Open(ctx, cfg.DB.DSN(), false)
	if err != nil {
		return err
	}
	if sqlDB, err := db.DB(); err == nil {
		defer sqlDB.Close()
	}
	store, err := newStorage(cfg)
	if err != nil {
		return err
	}
	res, err := property.BackfillWatermarks(ctx, property.NewPhotoBackfillRepository(db), photoStore{store}, dryRun)
	if err != nil {
		return err
	}
	if dryRun {
		fmt.Printf("Dry-run: %d foto belum diberi watermark. Tidak ada yang diubah.\n", res.Total)
		return nil
	}
	fmt.Printf("Selesai: %d dari %d foto diberi watermark, %d dilewati, %d gagal.\n", res.Done, res.Total, res.Skipped, res.Failed)
	if res.Failed > 0 {
		return fmt.Errorf("%d foto gagal diproses (lihat log); foto aslinya tidak diubah", res.Failed)
	}
	return nil
}
