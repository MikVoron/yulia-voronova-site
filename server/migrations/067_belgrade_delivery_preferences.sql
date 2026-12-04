BEGIN;

ALTER TABLE belgrade_shop_orders ADD COLUMN IF NOT EXISTS delivery_preference text
    CHECK (delivery_preference IN ('first', 'second', 'any'));
GRANT UPDATE (delivery_preference) ON belgrade_shop_orders TO smartplate;

ALTER TABLE belgrade_shop_notifications DROP CONSTRAINT IF EXISTS belgrade_shop_notifications_channel_check;
ALTER TABLE belgrade_shop_notifications ADD CONSTRAINT belgrade_shop_notifications_channel_check CHECK (
    channel IN ('email', 'admin_telegram', 'buyer_telegram', 'admin_courier_telegram', 'buyer_courier_telegram', 'buyer_delivery_preference')
);

COMMIT;
