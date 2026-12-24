-- Profil agen publik /agen/{slug} (PRD §5.5.1 WEB-AG-02, §13): slug unik per agen, diisi otomatis
-- dari users.name oleh trigger agar semua jalur pembuatan agen (dashboard, seed, test) konsisten.
-- Slug tidak berubah saat nama diedit (menjaga tautan yang sudah dibagikan). `masterpro` dicadangkan
-- untuk profil kantor.
BEGIN;

ALTER TABLE agents ADD COLUMN slug VARCHAR(70);

-- Dasar slug: huruf kecil, selain huruf/angka → "-", maks 60 karakter, kosong → "agen".
CREATE FUNCTION agent_slug_base(name TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT COALESCE(
    NULLIF(trim(BOTH '-' FROM left(trim(BOTH '-' FROM regexp_replace(lower(coalesce(name, '')), '[^a-z0-9]+', '-', 'g')), 60)), ''),
    'agen')
$$;

-- Slug unik: dasar, lalu dasar-2, dasar-3, … (melewati slug cadangan dan slug agen lain).
CREATE FUNCTION agent_unique_slug(base TEXT, self_id UUID) RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
  candidate TEXT := base;
  n INT := 1;
BEGIN
  WHILE candidate = 'masterpro' OR EXISTS (SELECT 1 FROM agents WHERE slug = candidate AND id <> self_id) LOOP
    n := n + 1;
    candidate := base || '-' || n;
  END LOOP;
  RETURN candidate;
END
$$;

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT a.id, u.name FROM agents a JOIN users u ON u.id = a.user_id ORDER BY a.created_at, a.id LOOP
    UPDATE agents SET slug = agent_unique_slug(agent_slug_base(r.name), r.id) WHERE id = r.id;
  END LOOP;
END
$$;

ALTER TABLE agents ALTER COLUMN slug SET NOT NULL;
ALTER TABLE agents ADD CONSTRAINT agents_slug_key UNIQUE (slug);

CREATE FUNCTION agents_assign_slug() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug := agent_unique_slug(agent_slug_base((SELECT name FROM users WHERE id = NEW.user_id)), NEW.id);
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER agents_assign_slug
  BEFORE INSERT ON agents
  FOR EACH ROW EXECUTE FUNCTION agents_assign_slug();

COMMIT;
