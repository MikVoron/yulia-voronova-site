BEGIN;

CREATE TABLE IF NOT EXISTS belgrade_delivery_promotion (
    id uuid PRIMARY KEY CHECK (id = '47fa458e-d62b-4138-83fc-b9343312a285'),
    enabled boolean NOT NULL DEFAULT false,
    starts_on date NOT NULL,
    ends_on date NOT NULL CHECK (ends_on >= starts_on),
    rates jsonb NOT NULL CHECK (jsonb_typeof(rates) = 'object'),
    version integer NOT NULL DEFAULT 1
);

INSERT INTO belgrade_delivery_promotion (id, starts_on, ends_on, rates) VALUES
    ('47fa458e-d62b-4138-83fc-b9343312a285', '2026-11-29', '2026-12-31',
      '{"9cfa4b41-1765-4ed4-aa8d-ec176bac8861":{"first":0,"repeat":0},
        "9cfa4b41-1765-4ed4-aa8d-ec176bac8862":{"first":0,"repeat":0},
        "9cfa4b41-1765-4ed4-aa8d-ec176bac8863":{"first":0,"repeat":300}}')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE belgrade_shop_orders
    ADD COLUMN IF NOT EXISTS delivery_house_key text,
    ADD COLUMN IF NOT EXISTS delivery_address_key text,
    ADD COLUMN IF NOT EXISTS standard_delivery_fee_rsd integer CHECK (standard_delivery_fee_rsd >= 0),
    ADD COLUMN IF NOT EXISTS delivery_rate_reason text,
    ADD COLUMN IF NOT EXISTS delivery_visit text CHECK (delivery_visit IN ('first', 'repeat')),
    ADD COLUMN IF NOT EXISTS delivery_promotion_id uuid REFERENCES belgrade_delivery_promotion (id),
    ADD COLUMN IF NOT EXISTS goods_discount_rsd integer NOT NULL DEFAULT 0 CHECK (goods_discount_rsd >= 0);

CREATE INDEX IF NOT EXISTS belgrade_delivery_house_history
    ON belgrade_shop_orders (delivery_house_key, id DESC) WHERE delivery_house_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS belgrade_delivery_address_history
    ON belgrade_shop_orders (delivery_address_key, id DESC) WHERE delivery_address_key IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS belgrade_delivery_first_promotion_once
    ON belgrade_shop_orders (delivery_address_key)
    WHERE delivery_rate_reason = 'promotion_first' AND delivery_fee_rsd = 0 AND status <> 'cancelled';

GRANT SELECT, UPDATE ON belgrade_delivery_promotion TO smartplate;
GRANT UPDATE (delivery_house_key, delivery_address_key, standard_delivery_fee_rsd,
    delivery_rate_reason, delivery_visit, delivery_promotion_id) ON belgrade_shop_orders TO smartplate;

ALTER TABLE belgrade_shop_order_events DROP CONSTRAINT IF EXISTS belgrade_shop_order_events_status_check;
ALTER TABLE belgrade_shop_order_events ADD CONSTRAINT belgrade_shop_order_events_status_check
    CHECK (status IN ('confirmed', 'completed', 'cancelled', 'delivery_offer', 'delivery_override', 'address_reviewed'));

COMMIT;
