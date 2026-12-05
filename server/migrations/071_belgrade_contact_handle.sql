BEGIN;

ALTER TABLE belgrade_shop_orders ADD COLUMN IF NOT EXISTS contact_handle varchar(100);

COMMIT;
