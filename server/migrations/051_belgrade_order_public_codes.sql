BEGIN;

ALTER TABLE belgrade_shop_orders
    ADD COLUMN IF NOT EXISTS public_code text NOT NULL
    DEFAULT ('BG-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 12)));

CREATE UNIQUE INDEX IF NOT EXISTS belgrade_shop_orders_public_code_idx
    ON belgrade_shop_orders (public_code);

COMMIT;
