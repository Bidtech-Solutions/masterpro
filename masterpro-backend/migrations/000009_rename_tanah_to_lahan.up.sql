-- Nama tampilan tipe tanah diganti "Lahan" (PRD §7.1, migrasi 000009). Slug tetap `tanah`.
UPDATE property_types SET name_id = 'Lahan' WHERE slug = 'tanah';
