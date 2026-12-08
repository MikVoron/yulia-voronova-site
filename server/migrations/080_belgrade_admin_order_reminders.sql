BEGIN;

ALTER TABLE belgrade_shop_orders ADD COLUMN IF NOT EXISTS admin_reminder_due_at timestamptz;
ALTER TABLE belgrade_shop_orders ALTER COLUMN admin_reminder_due_at SET DEFAULT (now() + interval '15 minutes');

CREATE INDEX IF NOT EXISTS belgrade_shop_orders_admin_reminder_due_idx
    ON belgrade_shop_orders (admin_reminder_due_at, id)
    WHERE status = 'pending_confirmation' AND admin_reminder_due_at IS NOT NULL;

GRANT UPDATE (admin_reminder_due_at) ON belgrade_shop_orders TO smartplate;

COMMIT;
