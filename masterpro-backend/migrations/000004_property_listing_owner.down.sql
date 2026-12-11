BEGIN;

UPDATE properties SET agent_id = listing_agent_id;
ALTER TABLE properties ALTER COLUMN agent_id SET NOT NULL;

DROP INDEX idx_properties_agent;
ALTER INDEX idx_properties_legacy_agent RENAME TO idx_properties_agent;

ALTER TABLE properties
  DROP COLUMN listing_agent_id,
  DROP COLUMN original_listing_agent_id,
  DROP COLUMN taken_over_at,
  DROP COLUMN owner_name,
  DROP COLUMN owner_phone;

COMMIT;
