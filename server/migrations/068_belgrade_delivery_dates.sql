BEGIN;

ALTER TABLE belgrade_shop_orders
    ADD COLUMN IF NOT EXISTS delivery_dates date[],
    ADD COLUMN IF NOT EXISTS delivery_dates_version integer,
    ADD COLUMN IF NOT EXISTS delivery_selected_date date,
    DROP CONSTRAINT IF EXISTS belgrade_delivery_dates_check,
    ADD CONSTRAINT belgrade_delivery_dates_check CHECK (
        (delivery_dates IS NULL AND delivery_dates_version IS NULL AND delivery_selected_date IS NULL) OR
        (delivery_dates IS NOT NULL AND delivery_dates_version IS NOT NULL
            AND cardinality(delivery_dates) BETWEEN 1 AND 3
            AND (delivery_selected_date IS NULL OR delivery_selected_date = ANY(delivery_dates)))
    );
GRANT UPDATE (delivery_dates, delivery_dates_version, delivery_selected_date) ON belgrade_shop_orders TO smartplate;

ALTER TABLE belgrade_shop_schedule_offers ALTER COLUMN fulfillment_time_end DROP NOT NULL;
ALTER TABLE belgrade_shop_schedule_offers ADD COLUMN IF NOT EXISTS time_only boolean NOT NULL DEFAULT false;

ALTER TABLE belgrade_shop_notifications DROP CONSTRAINT IF EXISTS belgrade_shop_notifications_channel_check;
ALTER TABLE belgrade_shop_notifications ADD CONSTRAINT belgrade_shop_notifications_channel_check CHECK (
    channel IN ('email', 'admin_telegram', 'buyer_telegram', 'admin_courier_telegram', 'buyer_courier_telegram',
        'buyer_delivery_preference', 'buyer_delivery_dates')
);
ALTER TABLE belgrade_shop_notifications DROP CONSTRAINT IF EXISTS belgrade_shop_notifications_event_kind_check;
ALTER TABLE belgrade_shop_notifications ADD CONSTRAINT belgrade_shop_notifications_event_kind_check CHECK (
    event_kind IN ('status', 'delivery_offer', 'schedule_offer', 'schedule_accepted', 'schedule_declined', 'schedule_countered',
        'delivery_preference_selected')
);

COMMIT;
