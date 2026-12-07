BEGIN;

ALTER TABLE belgrade_shop_orders
    ALTER COLUMN public_code SET DEFAULT ('BG-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 6)));

COMMIT;
