BEGIN;

ALTER TABLE belgrade_shop_orders
    ADD COLUMN IF NOT EXISTS delivery_offer_rsd integer CHECK (delivery_offer_rsd >= 0),
    ADD COLUMN IF NOT EXISTS delivery_agreed_at timestamptz;

ALTER TABLE belgrade_shop_order_events DROP CONSTRAINT IF EXISTS belgrade_shop_order_events_status_check;
ALTER TABLE belgrade_shop_order_events ADD CONSTRAINT belgrade_shop_order_events_status_check
    CHECK (status IN ('confirmed', 'completed', 'cancelled', 'delivery_offer'));

ALTER TABLE belgrade_shop_notifications ADD COLUMN IF NOT EXISTS event_kind text NOT NULL DEFAULT 'status'
    CHECK (event_kind IN ('status', 'delivery_offer'));

GRANT UPDATE (delivery_offer_rsd, delivery_agreed_at) ON belgrade_shop_orders TO smartplate;

COMMIT;
