BEGIN;

ALTER TABLE belgrade_shop_schedule_offers
    ADD COLUMN IF NOT EXISTS telegram_prompt_message_id bigint,
    ADD COLUMN IF NOT EXISTS buyer_date date,
    ADD COLUMN IF NOT EXISTS buyer_time time,
    ADD COLUMN IF NOT EXISTS buyer_time_end time,
    DROP CONSTRAINT IF EXISTS belgrade_shop_schedule_offers_state_check,
    ADD CONSTRAINT belgrade_shop_schedule_offers_state_check
        CHECK (state IN ('pending', 'accepted', 'declined', 'buyer_proposed', 'buyer_accepted')),
    DROP CONSTRAINT IF EXISTS belgrade_shop_schedule_offers_buyer_time_check,
    ADD CONSTRAINT belgrade_shop_schedule_offers_buyer_time_check CHECK (
        (state IN ('buyer_proposed', 'buyer_accepted') AND buyer_date IS NOT NULL AND buyer_time IS NOT NULL
            AND (buyer_time_end IS NULL OR buyer_time_end > buyer_time)) OR
        (state NOT IN ('buyer_proposed', 'buyer_accepted') AND buyer_date IS NULL AND buyer_time IS NULL AND buyer_time_end IS NULL)
    );

CREATE INDEX IF NOT EXISTS belgrade_shop_schedule_offers_prompt_idx ON belgrade_shop_schedule_offers (telegram_prompt_message_id)
    WHERE telegram_prompt_message_id IS NOT NULL;

ALTER TABLE belgrade_shop_notifications DROP CONSTRAINT belgrade_shop_notifications_event_kind_check;
ALTER TABLE belgrade_shop_notifications ADD CONSTRAINT belgrade_shop_notifications_event_kind_check
    CHECK (event_kind IN ('status', 'delivery_offer', 'schedule_offer', 'schedule_accepted', 'schedule_declined', 'schedule_countered'));

GRANT UPDATE (telegram_prompt_message_id, buyer_date, buyer_time, buyer_time_end) ON belgrade_shop_schedule_offers TO smartplate;

COMMIT;
