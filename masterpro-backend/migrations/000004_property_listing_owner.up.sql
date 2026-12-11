BEGIN;

ALTER TABLE properties
  ALTER COLUMN agent_id DROP NOT NULL,
  ADD COLUMN listing_agent_id UUID REFERENCES agents(id),
  ADD COLUMN original_listing_agent_id UUID REFERENCES agents(id),
  ADD COLUMN taken_over_at TIMESTAMPTZ,
  ADD COLUMN owner_name VARCHAR(120),
  ADD COLUMN owner_phone VARCHAR(20);

UPDATE properties SET listing_agent_id = agent_id;

ALTER INDEX idx_properties_agent RENAME TO idx_properties_legacy_agent;
CREATE INDEX idx_properties_agent ON properties (listing_agent_id, status) WHERE deleted_at IS NULL;

COMMIT;
