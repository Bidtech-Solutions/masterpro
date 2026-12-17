BEGIN;

DROP INDEX IF EXISTS idx_audit_logs_created;
DROP INDEX IF EXISTS idx_audit_logs_action;

DELETE FROM property_types WHERE id IN (6, 7, 8) AND NOT EXISTS (SELECT 1 FROM properties WHERE property_type_id IN (6, 7, 8));

DROP INDEX IF EXISTS idx_properties_visible;
DROP TRIGGER IF EXISTS properties_derive_status ON properties;
DROP FUNCTION IF EXISTS properties_derive_status();

ALTER TABLE properties
  DROP CONSTRAINT IF EXISTS chk_properties_availability_listing,
  DROP CONSTRAINT IF EXISTS chk_properties_visibility,
  DROP CONSTRAINT IF EXISTS chk_properties_price;
UPDATE properties SET price = 1 WHERE price < 1;
ALTER TABLE properties ADD CONSTRAINT properties_price_check CHECK (price > 0);

ALTER TABLE properties
  DROP COLUMN agent_commission_note, DROP COLUMN cluster_facilities, DROP COLUMN building_spec,
  DROP COLUMN units_available, DROP COLUMN handover_estimate, DROP COLUMN payment_scheme,
  DROP COLUMN kpr_banks, DROP COLUMN installment_estimate, DROP COLUMN promo_period,
  DROP COLUMN promo_text, DROP COLUMN down_payment_text, DROP COLUMN booking_fee_text,
  DROP COLUMN carport_text, DROP COLUMN leasehold_until, DROP COLUMN unit_variant,
  DROP COLUMN unit_type, DROP COLUMN product_name, DROP COLUMN project_name, DROP COLUMN developer_name,
  DROP COLUMN commission_agent_bps, DROP COLUMN commission_listing_side_bps, DROP COLUMN commission_gross_bps,
  DROP COLUMN private_fields, DROP COLUMN availability, DROP COLUMN visibility;

DROP TYPE property_availability;
DROP TYPE property_visibility;

COMMIT;
