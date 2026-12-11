BEGIN;

CREATE TYPE commission_side AS ENUM ('listing', 'closing');
CREATE TYPE commission_kind AS ENUM ('agent', 'referral', 'sharing', 'company_net', 'company_side');
CREATE TYPE entry_status AS ENUM ('unpaid', 'paid', 'forfeited');

CREATE TABLE sales (
    id UUID PRIMARY KEY,
    property_id UUID NOT NULL UNIQUE REFERENCES properties(id),
    price_snapshot BIGINT NOT NULL CHECK (price_snapshot > 0),
    gross_commission BIGINT NOT NULL CHECK (gross_commission >= 0),
    listing_agent_id UUID REFERENCES agents(id),
    closing_agent_id UUID REFERENCES agents(id),
    listing_leader_id UUID REFERENCES agents(id),
    closing_leader_id UUID REFERENCES agents(id),
    rates_snapshot JSONB NOT NULL,
    sold_at DATE NOT NULL,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (listing_agent_id IS NOT NULL OR listing_leader_id IS NULL),
    CHECK (closing_agent_id IS NOT NULL OR closing_leader_id IS NULL)
);
CREATE INDEX idx_sales_sold_at ON sales (sold_at);
CREATE INDEX idx_sales_listing_agent ON sales (listing_agent_id) WHERE listing_agent_id IS NOT NULL;
CREATE INDEX idx_sales_closing_agent ON sales (closing_agent_id) WHERE closing_agent_id IS NOT NULL;

CREATE TABLE commission_entries (
    id UUID PRIMARY KEY,
    sale_id UUID NOT NULL REFERENCES sales(id),
    side commission_side NOT NULL,
    beneficiary_type VARCHAR(7) NOT NULL,
    agent_id UUID REFERENCES agents(id),
    kind commission_kind NOT NULL,
    amount BIGINT NOT NULL CHECK (amount > 0),
    status entry_status NOT NULL DEFAULT 'unpaid',
    payout_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (sale_id, side, kind),
    CHECK (
        (beneficiary_type = 'agent' AND agent_id IS NOT NULL AND kind IN ('agent', 'referral', 'sharing')) OR
        (beneficiary_type = 'company' AND agent_id IS NULL AND kind IN ('company_net', 'company_side'))
    )
);
CREATE INDEX idx_commission_entries_agent_kind_status ON commission_entries (agent_id, kind, status);
CREATE INDEX idx_commission_entries_payout ON commission_entries (payout_id) WHERE payout_id IS NOT NULL;

CREATE TABLE sharing_profit_ledger (
    id UUID PRIMARY KEY,
    leader_id UUID NOT NULL REFERENCES agents(id),
    sale_id UUID REFERENCES sales(id),
    payout_id UUID,
    omset_delta BIGINT NOT NULL CHECK (omset_delta <> 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (sale_id IS NULL OR (payout_id IS NULL AND omset_delta > 0))
);
CREATE INDEX idx_sharing_profit_ledger_leader ON sharing_profit_ledger (leader_id);
CREATE INDEX idx_sharing_profit_ledger_sale ON sharing_profit_ledger (sale_id) WHERE sale_id IS NOT NULL;

COMMIT;
