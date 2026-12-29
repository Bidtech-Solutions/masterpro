package property

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"image"
	"image/jpeg"
	"net/http"
	"testing"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/imaging"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
)

type fakePhotoStore struct{ objects map[string][]byte }

func (s *fakePhotoStore) Get(_ context.Context, key string) ([]byte, error) {
	data, ok := s.objects[key]
	if !ok {
		return nil, errors.New("objek tidak ada")
	}
	return data, nil
}

func (s *fakePhotoStore) Put(_ context.Context, key, _ string, data []byte) error {
	s.objects[key] = data
	return nil
}

func (s *fakePhotoStore) Delete(_ context.Context, key string) error {
	delete(s.objects, key)
	return nil
}

type fakeBackfillRepo struct {
	images []models.PropertyImage
	gone   uuid.UUID // foto yang dihapus pengguna saat backfill berjalan
	err    error
}

func (r *fakeBackfillRepo) ListUnwatermarked(context.Context) ([]models.PropertyImage, error) {
	var out []models.PropertyImage
	for _, img := range r.images {
		if !img.Watermarked {
			out = append(out, img)
		}
	}
	return out, nil
}

func (r *fakeBackfillRepo) ReplaceObject(_ context.Context, oldKey string, img models.PropertyImage) (bool, error) {
	if r.err != nil {
		return false, r.err
	}
	for i := range r.images {
		if r.images[i].ID == img.ID && r.images[i].ObjectKey == oldKey && img.ID != r.gone {
			img.Watermarked = true
			r.images[i] = img
			return true, nil
		}
	}
	return false, nil
}

func backfillFixture(t *testing.T, n int) (*fakeBackfillRepo, *fakePhotoStore) {
	t.Helper()
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, image.NewGray(image.Rect(0, 0, 400, 300)), nil); err != nil {
		t.Fatal(err)
	}
	repo, store := &fakeBackfillRepo{}, &fakePhotoStore{objects: map[string][]byte{}}
	for i := range n {
		key := fmt.Sprintf("properties/lama/%d.jpg", i)
		repo.images = append(repo.images, models.PropertyImage{ID: uuid.New(), PropertyID: uuid.New(), ObjectKey: key})
		store.objects[key] = buf.Bytes()
	}
	return repo, store
}

func TestBackfillWatermarks(t *testing.T) {
	ctx := context.Background()
	repo, store := backfillFixture(t, 4)
	store.objects["properties/lama/1.jpg"] = []byte("rusak")
	delete(store.objects, "properties/lama/2.jpg")
	repo.gone = repo.images[3].ID

	// Dry-run tidak mengubah apa pun.
	res, err := BackfillWatermarks(ctx, repo, store, true)
	if err != nil || res != (PhotoBackfillResult{Total: 4}) || len(store.objects) != 3 {
		t.Fatalf("dry-run: %+v, objek %d, err %v", res, len(store.objects), err)
	}

	res, err = BackfillWatermarks(ctx, repo, store, false)
	if err != nil || res != (PhotoBackfillResult{Total: 4, Done: 1, Skipped: 1, Failed: 2}) {
		t.Fatalf("hasil: %+v, err %v", res, err)
	}
	done := repo.images[0]
	if !done.Watermarked || done.ObjectKey == "properties/lama/0.jpg" || done.Width != 400 || done.Height != 300 {
		t.Errorf("foto 0: %+v", done)
	}
	if http.DetectContentType(store.objects[done.ObjectKey]) != imaging.ContentType {
		t.Error("objek baru harus WebP")
	}
	if _, ok := store.objects["properties/lama/0.jpg"]; ok {
		t.Error("objek asli seharusnya terhapus")
	}
	if string(store.objects["properties/lama/1.jpg"]) != "rusak" || repo.images[1].Watermarked {
		t.Error("foto yang gagal harus dibiarkan apa adanya")
	}
	// Tersisa: hasil foto 0, asli foto 1, asli foto 3 (hasil barunya dibersihkan).
	if len(store.objects) != 3 {
		t.Errorf("objek tersisa %d, want 3", len(store.objects))
	}

	// Dijalankan ulang: yang sudah selesai tidak diproses lagi.
	if res, _ = BackfillWatermarks(ctx, repo, store, true); res.Total != 3 {
		t.Errorf("sisa = %d, want 3", res.Total)
	}
}

func TestBackfillWatermarks_KeepsOriginalOnDBError(t *testing.T) {
	repo, store := backfillFixture(t, 1)
	repo.err = errors.New("koneksi putus")
	res, err := BackfillWatermarks(context.Background(), repo, store, false)
	if err != nil || res.Failed != 1 {
		t.Fatalf("hasil: %+v, err %v", res, err)
	}
	if _, ok := store.objects["properties/lama/0.jpg"]; !ok {
		t.Error("foto asli tidak boleh hilang saat database gagal")
	}
}

func TestImageFailure_Codes(t *testing.T) {
	for err, want := range map[error]string{
		imaging.ErrUnsupported: "UNSUPPORTED_MEDIA_TYPE",
		imaging.ErrTooLarge:    "IMAGE_TOO_LARGE",
		imaging.ErrInvalid:     "INVALID_IMAGE",
		errors.New("lain"):     "PROCESSING_FAILED",
	} {
		if got := imageFailure("a.jpg", err); got.Code != want || got.Filename != "a.jpg" || got.Message == "" {
			t.Errorf("%v → %+v, want %s", err, got, want)
		}
	}
}
