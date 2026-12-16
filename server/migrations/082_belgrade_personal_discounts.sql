BEGIN;
CREATE TABLE IF NOT EXISTS belgrade_personal_discounts (
  id uuid PRIMARY KEY,
  code text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  customer_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  source_order bigint REFERENCES belgrade_shop_orders(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('percent','rsd')),
  amount integer NOT NULL CHECK (amount > 0 AND (kind <> 'percent' OR amount <= 100)),
  message text NOT NULL,
  expires date NOT NULL,
  max_uses integer NOT NULL CHECK (max_uses > 0),
  uses integer NOT NULL DEFAULT 0 CHECK (uses BETWEEN 0 AND max_uses),
  email_sent_at timestamptz,
  telegram_sent_at timestamptz
);
CREATE INDEX IF NOT EXISTS belgrade_personal_contacts ON belgrade_personal_discounts(email,phone,expires);
ALTER TABLE belgrade_shop_orders
  ADD COLUMN IF NOT EXISTS personal_discount_id uuid REFERENCES belgrade_personal_discounts(id),
  ADD COLUMN IF NOT EXISTS personal_discount_rsd integer NOT NULL DEFAULT 0
    CHECK (personal_discount_rsd BETWEEN 0 AND goods_discount_rsd);
ALTER TABLE belgrade_shop_orders DROP CONSTRAINT IF EXISTS belgrade_shop_orders_subtotal_rsd_check;
ALTER TABLE belgrade_shop_orders ADD CONSTRAINT belgrade_shop_orders_subtotal_rsd_check CHECK (subtotal_rsd >= 0);
GRANT SELECT, INSERT, UPDATE (uses,email_sent_at,telegram_sent_at) ON belgrade_personal_discounts TO smartplate;
COMMIT;
