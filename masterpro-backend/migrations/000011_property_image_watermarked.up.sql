-- Penanda foto yang sudah diolah dan diberi watermark MasterPro (PRD PRP-19, migrasi 000011).
-- Foto lama bernilai false sampai diproses `api watermark-photos`.
ALTER TABLE property_images ADD COLUMN watermarked BOOLEAN NOT NULL DEFAULT false;
