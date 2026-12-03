BEGIN;

CREATE TABLE IF NOT EXISTS belgrade_shop_couriers (
    order_id bigint PRIMARY KEY REFERENCES belgrade_shop_orders (id) ON DELETE CASCADE,
    invite_digest text NOT NULL UNIQUE,
    invite_expires_at timestamptz NOT NULL,
    courier_chat_id bigint,
    eta_state text CHECK (eta_state IN ('sent', 'uncertain')),
    tracking_requested_at timestamptz,
    tracking_expires_at timestamptz,
    source_message_id bigint,
    last_update_id bigint,
    buyer_chat_id bigint,
    buyer_message_id bigint,
    CHECK ((buyer_chat_id IS NULL) = (buyer_message_id IS NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS belgrade_courier_one_tracking_idx
    ON belgrade_shop_couriers (courier_chat_id) WHERE tracking_requested_at IS NOT NULL;

GRANT SELECT, INSERT, UPDATE ON belgrade_shop_couriers TO smartplate;

COMMIT;
