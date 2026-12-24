package property

import (
	"errors"
	"testing"

	"github.com/gin-gonic/gin/binding"
	"github.com/go-playground/validator/v10"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
)

// furnishingError mengembalikan true bila validasi struct gagal pada field Furnishing.
func furnishingError(t *testing.T, req any) bool {
	t.Helper()
	err := binding.Validator.ValidateStruct(req)
	if err == nil {
		return false
	}
	var verrs validator.ValidationErrors
	if !errors.As(err, &verrs) {
		t.Fatalf("error validasi tidak terduga: %v", err)
	}
	for _, fe := range verrs {
		if fe.Field() == "Furnishing" {
			return true
		}
	}
	return false
}

// Regresi: form dashboard sempat mengirim "full_furnished", padahal enum DB furnishing_type
// (dan API.md §4) memakai "fully_furnished", sehingga listing gagal disimpan.
func TestFurnishingBindingMatchesDBEnum(t *testing.T) {
	valid := []models.Furnishing{"unfurnished", "semi_furnished", models.FullyFurnished}
	for _, v := range valid {
		f := v
		if furnishingError(t, &CreatePropertyRequest{Furnishing: &f}) {
			t.Errorf("create: %q seharusnya valid", v)
		}
		if furnishingError(t, &UpdatePropertyRequest{Furnishing: &f}) {
			t.Errorf("update: %q seharusnya valid", v)
		}
	}

	invalid := models.Furnishing("full_furnished")
	if !furnishingError(t, &CreatePropertyRequest{Furnishing: &invalid}) {
		t.Error("create: \"full_furnished\" seharusnya ditolak")
	}
	if !furnishingError(t, &UpdatePropertyRequest{Furnishing: &invalid}) {
		t.Error("update: \"full_furnished\" seharusnya ditolak")
	}
}
