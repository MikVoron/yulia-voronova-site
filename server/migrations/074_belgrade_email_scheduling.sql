BEGIN;

ALTER TABLE belgrade_shop_orders ADD COLUMN IF NOT EXISTS delivery_email_availability jsonb;
ALTER TABLE belgrade_shop_schedule_offers ADD COLUMN IF NOT EXISTS alternative_start time;
GRANT INSERT (delivery_email_availability), UPDATE (delivery_email_availability) ON belgrade_shop_orders TO smartplate;
GRANT INSERT (alternative_start) ON belgrade_shop_schedule_offers TO smartplate;

ALTER TABLE belgrade_shop_notifications DROP CONSTRAINT belgrade_shop_notifications_event_kind_check;
ALTER TABLE belgrade_shop_notifications ADD CONSTRAINT belgrade_shop_notifications_event_kind_check CHECK (
    event_kind IN ('status', 'delivery_offer', 'schedule_offer', 'schedule_accepted', 'schedule_declined', 'schedule_countered',
        'delivery_preference_selected', 'delivery_dates_email')
);

COMMIT;
