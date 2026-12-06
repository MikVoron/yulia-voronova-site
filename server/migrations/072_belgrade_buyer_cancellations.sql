BEGIN;

ALTER TABLE belgrade_shop_order_events
    ALTER COLUMN actor_id DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS cancellation_reason varchar(500),
    DROP CONSTRAINT IF EXISTS belgrade_shop_order_events_actor_check,
    ADD CONSTRAINT belgrade_shop_order_events_actor_check CHECK (
        (actor_id IS NOT NULL AND cancellation_reason IS NULL) OR (actor_id IS NULL AND status = 'cancelled')
    );

COMMIT;
