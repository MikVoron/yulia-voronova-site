BEGIN;

ALTER TABLE belgrade_shop_orders
    ADD COLUMN IF NOT EXISTS tracking_token uuid NOT NULL DEFAULT gen_random_uuid(),
    ADD COLUMN IF NOT EXISTS contact_channel text NOT NULL DEFAULT 'phone'
        CHECK (contact_channel IN ('phone', 'whatsapp', 'viber'));

CREATE UNIQUE INDEX IF NOT EXISTS belgrade_shop_orders_tracking_token_idx
    ON belgrade_shop_orders (tracking_token);

COMMIT;
