BEGIN;

CREATE TYPE payout_kind AS ENUM ('listing', 'closing', 'referral', 'sharing');

CREATE TABLE payouts (
    id UUID PRIMARY KEY,
    agent_id UUID NOT NULL REFERENCES agents(id),
    kind payout_kind NOT NULL,
    amount BIGINT NOT NULL CHECK (amount > 0),
    paid_at DATE NOT NULL,
    method VARCHAR(40) NOT NULL CHECK (btrim(method) <> ''),
    note VARCHAR(500) NOT NULL DEFAULT '',
    invoice_no TEXT NOT NULL UNIQUE,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    request_hash BYTEA CHECK (octet_length(request_hash) = 32)
);
CREATE INDEX idx_payouts_agent_paid_at ON payouts (agent_id, paid_at DESC);
CREATE INDEX idx_payouts_paid_at ON payouts (paid_at DESC);
CREATE INDEX idx_commission_entries_sale ON commission_entries (sale_id);

CREATE TABLE invoice_counters (
    scope TEXT PRIMARY KEY CHECK (scope = 'overall' OR scope ~ '^[0-9]{8}$'),
    last_value INTEGER NOT NULL CHECK (last_value > 0)
);

ALTER TABLE commission_entries ADD CONSTRAINT commission_entries_payout_fk
    FOREIGN KEY (payout_id) REFERENCES payouts(id);
ALTER TABLE sharing_profit_ledger ADD CONSTRAINT sharing_profit_ledger_payout_fk
    FOREIGN KEY (payout_id) REFERENCES payouts(id);
CREATE UNIQUE INDEX idx_sharing_profit_ledger_payout ON sharing_profit_ledger (payout_id)
    WHERE payout_id IS NOT NULL;

COMMIT;
