BEGIN;

ALTER TABLE belgrade_shop_couriers ADD COLUMN IF NOT EXISTS handover_reported_at timestamptz;

ALTER TABLE belgrade_shop_notifications DROP CONSTRAINT IF EXISTS belgrade_shop_notifications_channel_check;
ALTER TABLE belgrade_shop_notifications ADD CONSTRAINT belgrade_shop_notifications_channel_check
    CHECK (channel IN ('email', 'admin_telegram', 'buyer_telegram', 'admin_courier_telegram'));

COMMIT;
