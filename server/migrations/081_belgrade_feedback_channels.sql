BEGIN;
ALTER TABLE belgrade_shop_orders
  ADD COLUMN IF NOT EXISTS feedback_other_at timestamptz,
  ADD COLUMN IF NOT EXISTS feedback_other_channel text CHECK (feedback_other_channel IN ('telegram', 'manual'));
GRANT UPDATE (feedback_other_at, feedback_other_channel) ON belgrade_shop_orders TO smartplate;
COMMIT;
