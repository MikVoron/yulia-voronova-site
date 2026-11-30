BEGIN;

ALTER TABLE belgrade_shop_orders ADD COLUMN IF NOT EXISTS fulfillment_time_end time
    CHECK (fulfillment_time_end IS NULL OR fulfillment_time_end > fulfillment_time);
ALTER TABLE belgrade_shop_notifications ADD COLUMN IF NOT EXISTS fulfillment_time_end time;
ALTER TABLE belgrade_shop_notifications DROP CONSTRAINT IF EXISTS belgrade_shop_notifications_event_kind_check;
ALTER TABLE belgrade_shop_notifications ADD CONSTRAINT belgrade_shop_notifications_event_kind_check
    CHECK (event_kind IN ('status', 'delivery_offer', 'schedule_offer', 'schedule_accepted', 'schedule_declined'));

CREATE TABLE IF NOT EXISTS belgrade_shop_schedule_offers (
    order_id bigint NOT NULL REFERENCES belgrade_shop_orders (id),
    order_version integer NOT NULL,
    proposed_by uuid NOT NULL,
    state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'accepted', 'declined')),
    fulfillment_date date NOT NULL,
    fulfillment_time time NOT NULL,
    fulfillment_time_end time NOT NULL CHECK (fulfillment_time_end > fulfillment_time),
    delivery_fee_rsd integer NOT NULL CHECK (delivery_fee_rsd >= 0),
    record_delivery_agreement boolean NOT NULL,
    PRIMARY KEY (order_id, order_version)
);

GRANT UPDATE (fulfillment_time_end) ON belgrade_shop_orders TO smartplate;
GRANT SELECT, INSERT ON belgrade_shop_schedule_offers TO smartplate;
GRANT UPDATE (state) ON belgrade_shop_schedule_offers TO smartplate;

COMMIT;
