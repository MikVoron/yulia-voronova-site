BEGIN;

ALTER TABLE belgrade_shop_orders ADD COLUMN IF NOT EXISTS reserve_on_confirmation boolean NOT NULL DEFAULT false;
GRANT UPDATE (reserved_packs) ON belgrade_shop_order_lines TO smartplate;

CREATE TABLE IF NOT EXISTS belgrade_order_submissions (
    request_id uuid PRIMARY KEY,
    ip_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    email_hash text NOT NULL,
    challenged boolean NOT NULL,
    email_failed boolean NOT NULL DEFAULT false,
    code_hash text,
    failed_attempts integer NOT NULL DEFAULT 0
);

GRANT SELECT, INSERT, UPDATE, DELETE ON belgrade_order_submissions TO smartplate;

COMMIT;
