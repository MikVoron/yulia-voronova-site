BEGIN;

ALTER TABLE belgrade_shop_orders
    ADD COLUMN IF NOT EXISTS fulfillment_date date,
    ADD COLUMN IF NOT EXISTS fulfillment_time time,
    ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS belgrade_shop_orders_status_id_idx
    ON belgrade_shop_orders (status, id DESC);

CREATE TABLE IF NOT EXISTS belgrade_shop_order_events (
    order_id bigint NOT NULL REFERENCES belgrade_shop_orders (id),
    order_version integer NOT NULL,
    actor_id uuid NOT NULL,
    status text NOT NULL CHECK (status IN ('confirmed', 'completed', 'cancelled')),
    delivery_fee_rsd integer,
    fulfillment_date date,
    fulfillment_time time,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (order_id, order_version)
);

GRANT UPDATE (status, delivery_fee_rsd, fulfillment_date, fulfillment_time, version, updated_at)
    ON belgrade_shop_orders TO smartplate;
GRANT SELECT, INSERT ON belgrade_shop_order_events TO smartplate;

COMMIT;
