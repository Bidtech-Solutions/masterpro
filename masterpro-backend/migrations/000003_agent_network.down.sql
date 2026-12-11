BEGIN;

DROP TRIGGER sync_agent_status_from_user ON users;
DROP FUNCTION sync_agent_status_from_user();
DROP TABLE leader_change_logs;

ALTER TABLE agents
  DROP COLUMN leader_id,
  DROP COLUMN join_method,
  DROP COLUMN status,
  DROP COLUMN exited_at;

DROP TYPE join_method;
DROP TYPE agent_status;

COMMIT;
