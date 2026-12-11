BEGIN;

DROP INDEX idx_sharing_profit_ledger_payout;
ALTER TABLE sharing_profit_ledger DROP CONSTRAINT sharing_profit_ledger_payout_fk;
ALTER TABLE commission_entries DROP CONSTRAINT commission_entries_payout_fk;
DROP INDEX idx_commission_entries_sale;
DROP TABLE invoice_counters;
DROP TABLE payouts;
DROP TYPE payout_kind;

COMMIT;
