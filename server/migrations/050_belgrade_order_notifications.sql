BEGIN;

ALTER TABLE belgrade_shop_orders
    ADD COLUMN IF NOT EXISTS telegram_chat_id bigint,
    ADD COLUMN IF NOT EXISTS telegram_username text,
    ADD COLUMN IF NOT EXISTS telegram_linked_at timestamptz;

CREATE INDEX IF NOT EXISTS belgrade_shop_orders_telegram_chat_idx
    ON belgrade_shop_orders (telegram_chat_id) WHERE telegram_chat_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS belgrade_shop_notifications (
    order_id bigint NOT NULL REFERENCES belgrade_shop_orders (id),
    order_version integer NOT NULL,
    channel text NOT NULL CHECK (channel IN ('email', 'admin_telegram', 'buyer_telegram')),
    order_status text NOT NULL CHECK (order_status IN ('pending_confirmation', 'confirmed', 'completed', 'cancelled')),
    delivery_fee_rsd integer,
    fulfillment_date date,
    fulfillment_time time,
    state text NOT NULL DEFAULT 'pending'
        CHECK (state IN ('pending', 'sending', 'sent', 'failed', 'uncertain', 'skipped')),
    attempts integer NOT NULL DEFAULT 0,
    due_at timestamptz NOT NULL DEFAULT now(),
    lease_token uuid,
    lease_until timestamptz,
    PRIMARY KEY (order_id, order_version, channel)
);

CREATE INDEX IF NOT EXISTS belgrade_shop_notifications_due_idx
    ON belgrade_shop_notifications (channel, due_at) WHERE state = 'pending';

GRANT UPDATE (telegram_chat_id, telegram_username, telegram_linked_at) ON belgrade_shop_orders TO smartplate;
GRANT SELECT, INSERT, UPDATE ON belgrade_shop_notifications TO smartplate;

COMMIT;
