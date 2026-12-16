-- One-time correction for the active December 2026 Kitchen promotion.
-- Keep the regular fees and promotion dates unchanged.
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $$
DECLARE
  promo belgrade_delivery_promotion%ROWTYPE;
  zone3 CONSTANT text := '9cfa4b41-1765-4ed4-aa8d-ec176bac8863';
  today date := (now() AT TIME ZONE 'Europe/Belgrade')::date;
BEGIN
  SELECT * INTO STRICT promo FROM belgrade_delivery_promotion FOR UPDATE;
  IF NOT promo.enabled OR promo.ends_on <> DATE '2026-12-31'
     OR today NOT BETWEEN promo.starts_on AND promo.ends_on THEN
    RAISE EXCEPTION 'December promotion changed or inactive';
  END IF;
  IF NOT EXISTS (SELECT FROM belgrade_delivery_settings WHERE enabled)
     OR (SELECT count(*) FROM belgrade_delivery_zones WHERE state = 'active') <> 3
     OR EXISTS (SELECT FROM belgrade_delivery_zones WHERE state = 'active'
       AND (id::text NOT IN ('9cfa4b41-1765-4ed4-aa8d-ec176bac8861',
         '9cfa4b41-1765-4ed4-aa8d-ec176bac8862',zone3)
         OR promo.rates->id::text->'first' IS DISTINCT FROM '0'::jsonb
         OR (id::text <> zone3 AND promo.rates->id::text->'repeat' IS DISTINCT FROM '0'::jsonb)))
     OR jsonb_typeof(promo.rates->zone3->'repeat') IS DISTINCT FROM 'number' THEN
    RAISE EXCEPTION 'Unexpected delivery zones or promotional rates';
  END IF;
  IF promo.rates->zone3->'repeat' <> '0'::jsonb THEN
    UPDATE belgrade_delivery_promotion
    SET rates = jsonb_set(rates, ARRAY[zone3,'repeat'], '0'::jsonb, false), version = version + 1
    WHERE id = promo.id;
  END IF;
END $$;
SELECT ends_on, rates, version FROM belgrade_delivery_promotion;
COMMIT;
