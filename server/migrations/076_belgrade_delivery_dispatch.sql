BEGIN;

ALTER TABLE belgrade_shop_orders ADD COLUMN IF NOT EXISTS delivery_dispatched_at timestamptz;
GRANT UPDATE (delivery_dispatched_at) ON belgrade_shop_orders TO smartplate;

COMMIT;
