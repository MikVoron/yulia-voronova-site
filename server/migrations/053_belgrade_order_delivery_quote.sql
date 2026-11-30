BEGIN;

ALTER TABLE belgrade_shop_orders
    ADD COLUMN IF NOT EXISTS delivery_zone_id uuid REFERENCES belgrade_delivery_zones (id),
    ADD COLUMN IF NOT EXISTS delivery_zone_name text,
    ADD COLUMN IF NOT EXISTS delivery_fee_source text CHECK (delivery_fee_source IN ('zone', 'manual'));

GRANT UPDATE (delivery_zone_id, delivery_zone_name, delivery_fee_source) ON belgrade_shop_orders TO smartplate;

COMMIT;
