BEGIN;

DROP TRIGGER IF EXISTS agents_assign_slug ON agents;
DROP FUNCTION IF EXISTS agents_assign_slug();
ALTER TABLE agents DROP COLUMN IF EXISTS slug;
DROP FUNCTION IF EXISTS agent_unique_slug(TEXT, UUID);
DROP FUNCTION IF EXISTS agent_slug_base(TEXT);

COMMIT;
