-- Fasilitas tambahan per listing (teks bebas) di luar daftar tetap `facilities` (PRD PRP-18, migrasi 000010).
ALTER TABLE properties ADD COLUMN custom_facilities JSONB NOT NULL DEFAULT '[]'::jsonb;
