BEGIN;

ALTER TABLE belgrade_shop_schedule_offers ADD COLUMN IF NOT EXISTS alternative_starts time[];
GRANT INSERT (alternative_starts) ON belgrade_shop_schedule_offers TO smartplate;

COMMIT;
