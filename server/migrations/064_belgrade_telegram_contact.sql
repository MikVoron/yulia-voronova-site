BEGIN;

ALTER TABLE belgrade_shop_orders
    DROP CONSTRAINT IF EXISTS belgrade_shop_orders_contact_channel_check,
    ADD CONSTRAINT belgrade_shop_orders_contact_channel_check
        CHECK (contact_channel IN ('phone', 'whatsapp', 'viber', 'telegram'));

COMMIT;
