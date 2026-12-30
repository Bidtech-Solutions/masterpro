package config

import (
	"slices"
	"strings"
	"testing"
)

func TestLoadCORSOrigins(t *testing.T) {
	t.Setenv("JWT_SECRET", strings.Repeat("x", 64))
	t.Setenv("COOKIE_SECURE", "true")
	t.Setenv("TRUSTED_PLATFORM", "")
	for _, key := range []string{"DB_NAME", "DB_USER", "DB_PASSWORD", "REVALIDATE_SECRET", "S3_ACCESS_KEY", "S3_SECRET_KEY"} {
		t.Setenv(key, "test")
	}

	for _, tc := range []struct {
		name, env, origins string
		want               []string
	}{
		{"default lokal", "development", "", []string{"http://localhost", "http://masterpro.localhost", "http://agen.localhost"}},
		{"override lokal", "development", "http://localhost:3000", []string{"http://localhost:3000"}},
		{"produksi tanpa konfigurasi", "production", "", nil},
		{"produksi terkonfigurasi", "production", "https://masterpro.co.id", []string{"https://masterpro.co.id"}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			t.Setenv("APP_ENV", tc.env)
			t.Setenv("CORS_ALLOWED_ORIGINS", tc.origins)
			cfg, err := Load()
			if err != nil {
				t.Fatal(err)
			}
			if !slices.Equal(cfg.CORSOrigins, tc.want) {
				t.Fatalf("CORSOrigins = %v, want %v", cfg.CORSOrigins, tc.want)
			}
		})
	}
}
