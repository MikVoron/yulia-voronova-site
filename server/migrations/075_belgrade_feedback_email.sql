BEGIN;

ALTER TABLE belgrade_shop_orders ADD COLUMN IF NOT EXISTS feedback_email_sent_at timestamptz;
GRANT UPDATE (feedback_email_sent_at) ON belgrade_shop_orders TO smartplate;

COMMIT;
