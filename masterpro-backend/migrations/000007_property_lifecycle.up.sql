-- v1.2 (PRD §7.2, §7.8, §7.11, §7.12): siklus listing tiga sumbu, skema komisi per properti,
-- visibilitas field, data primary developer, jenis properti baru, indeks audit.
BEGIN;

CREATE TYPE property_visibility   AS ENUM ('public', 'hidden');
CREATE TYPE property_availability AS ENUM ('open', 'sold', 'rented', 'inactive');

ALTER TABLE properties
  ADD COLUMN visibility   property_visibility   NOT NULL DEFAULT 'hidden',
  ADD COLUMN availability property_availability NOT NULL DEFAULT 'open',
  ADD COLUMN private_fields JSONB NOT NULL
    DEFAULT '["latitude","longitude","agent_commission_note","booking_fee_text","kpr_banks","payment_scheme"]'::jsonb,
  ADD COLUMN commission_gross_bps        INTEGER NOT NULL DEFAULT 300  CHECK (commission_gross_bps > 0 AND commission_gross_bps <= 10000),
  ADD COLUMN commission_listing_side_bps INTEGER NOT NULL DEFAULT 2500 CHECK (commission_listing_side_bps BETWEEN 0 AND 10000),
  ADD COLUMN commission_agent_bps        INTEGER NOT NULL DEFAULT 8000 CHECK (commission_agent_bps BETWEEN 0 AND 10000),
  ADD COLUMN developer_name         VARCHAR(120),
  ADD COLUMN project_name           VARCHAR(120),
  ADD COLUMN product_name           VARCHAR(120),
  ADD COLUMN unit_type              VARCHAR(80),
  ADD COLUMN unit_variant           VARCHAR(80),
  ADD COLUMN leasehold_until        VARCHAR(60),
  ADD COLUMN carport_text           VARCHAR(80),
  ADD COLUMN booking_fee_text       VARCHAR(120),
  ADD COLUMN down_payment_text      VARCHAR(120),
  ADD COLUMN promo_text             VARCHAR(255),
  ADD COLUMN promo_period           VARCHAR(120),
  ADD COLUMN installment_estimate   VARCHAR(160),
  ADD COLUMN kpr_banks              JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN payment_scheme         VARCHAR(255),
  ADD COLUMN handover_estimate      VARCHAR(120),
  ADD COLUMN units_available        VARCHAR(80),
  ADD COLUMN building_spec          TEXT,
  ADD COLUMN cluster_facilities     JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN agent_commission_note  VARCHAR(120);

-- Backfill dari kolom status lama.
UPDATE properties SET
  published_at = CASE WHEN status = 'draft' THEN published_at ELSE COALESCE(published_at, created_at) END,
  visibility   = CASE WHEN status IN ('active', 'rented') THEN 'public'::property_visibility ELSE 'hidden'::property_visibility END,
  availability = CASE status
                   WHEN 'sold'     THEN 'sold'::property_availability
                   WHEN 'rented'   THEN 'rented'::property_availability
                   WHEN 'inactive' THEN 'inactive'::property_availability
                   ELSE 'open'::property_availability
                 END;

-- Draf boleh menyimpan harga kosong (0); Publish mensyaratkan harga > 0.
ALTER TABLE properties DROP CONSTRAINT properties_price_check;
ALTER TABLE properties
  ADD CONSTRAINT chk_properties_price CHECK (price >= 0 AND (published_at IS NULL OR price > 0)),
  ADD CONSTRAINT chk_properties_visibility CHECK (
    (published_at IS NOT NULL OR visibility = 'hidden') AND
    (availability IN ('open', 'rented') OR visibility = 'hidden')
  ),
  ADD CONSTRAINT chk_properties_availability_listing CHECK (
    NOT (availability = 'sold'   AND listing_type <> 'sale') AND
    NOT (availability = 'rented' AND listing_type <> 'rent')
  );

-- `status` menjadi nilai turunan read-only (kompatibilitas laporan lama) dan Publish tidak bisa dibatalkan.
CREATE FUNCTION properties_derive_status() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.published_at IS NOT NULL AND NEW.published_at IS NULL THEN
    RAISE EXCEPTION 'listing yang sudah dipublikasikan tidak dapat kembali menjadi draf' USING ERRCODE = '23514';
  END IF;
  NEW.status := CASE
    WHEN NEW.published_at IS NULL THEN 'draft'::property_status
    WHEN NEW.availability = 'sold'     THEN 'sold'::property_status
    WHEN NEW.availability = 'rented'   THEN 'rented'::property_status
    WHEN NEW.availability = 'inactive' THEN 'inactive'::property_status
    WHEN NEW.visibility = 'public'     THEN 'active'::property_status
    ELSE 'inactive'::property_status
  END;
  RETURN NEW;
END $$;

CREATE TRIGGER properties_derive_status
  BEFORE INSERT OR UPDATE ON properties
  FOR EACH ROW EXECUTE FUNCTION properties_derive_status();

CREATE INDEX idx_properties_visible ON properties (listing_type, published_at DESC)
  WHERE deleted_at IS NULL AND visibility = 'public' AND availability IN ('open', 'rented');

-- Jenis properti baru (daftar baku di sistem).
INSERT INTO property_types (id, slug, name_id, name_en, allow_sale, allow_rent, sort_order) VALUES
  (6, 'soho',   'Soho',   'SOHO',      true, true, 6),
  (7, 'gudang', 'Gudang', 'Warehouse', true, true, 7),
  (8, 'villa',  'Villa',  'Villa',     true, true, 8);

-- Filter audit trail.
CREATE INDEX idx_audit_logs_action ON audit_logs (action, created_at DESC);
CREATE INDEX idx_audit_logs_created ON audit_logs (created_at DESC);

COMMIT;
