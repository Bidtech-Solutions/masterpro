BEGIN;

CREATE TYPE agent_status AS ENUM ('active', 'inactive', 'exited');
CREATE TYPE join_method AS ENUM ('sponsoring', 'distribusi', 'generasi_pertama');

ALTER TABLE agents
  ADD COLUMN leader_id UUID REFERENCES agents(id),
  ADD COLUMN join_method join_method NOT NULL DEFAULT 'generasi_pertama',
  ADD COLUMN status agent_status NOT NULL DEFAULT 'active',
  ADD COLUMN exited_at TIMESTAMPTZ,
  ADD CONSTRAINT chk_agents_leader_not_self CHECK (leader_id <> id),
  ADD CONSTRAINT chk_agents_first_generation CHECK (join_method <> 'generasi_pertama' OR leader_id IS NULL);

CREATE INDEX idx_agents_leader ON agents (leader_id);

UPDATE agents SET status = users.status::text::agent_status
FROM users WHERE users.id = agents.user_id;

CREATE TABLE leader_change_logs (
  id             BIGSERIAL PRIMARY KEY,
  agent_id       UUID NOT NULL REFERENCES agents(id),
  from_leader_id UUID REFERENCES agents(id),
  to_leader_id   UUID REFERENCES agents(id),
  changed_by     UUID REFERENCES users(id),
  changed_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  reason         TEXT,
  join_method    join_method NOT NULL
);

CREATE INDEX idx_leader_change_logs_agent ON leader_change_logs (agent_id, changed_at DESC);

INSERT INTO leader_change_logs (agent_id, join_method, reason)
SELECT id, join_method, 'Penempatan agen lama di bawah perusahaan saat migrasi' FROM agents;

CREATE FUNCTION sync_agent_status_from_user() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE agents SET status = NEW.status::text::agent_status
  WHERE user_id = NEW.id AND status <> 'exited';
  RETURN NEW;
END;
$$;

CREATE TRIGGER sync_agent_status_from_user
AFTER UPDATE OF status ON users
FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION sync_agent_status_from_user();

COMMIT;
