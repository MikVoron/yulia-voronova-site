BEGIN;

CREATE TABLE IF NOT EXISTS belgrade_shop_courier_map_stops (
    chat_id bigint NOT NULL,
    message_id bigint NOT NULL,
    expires_at timestamptz NOT NULL,
    retry_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (chat_id, message_id)
);

GRANT SELECT, INSERT, DELETE ON belgrade_shop_courier_map_stops TO smartplate;
GRANT UPDATE (retry_at) ON belgrade_shop_courier_map_stops TO smartplate;

COMMIT;
