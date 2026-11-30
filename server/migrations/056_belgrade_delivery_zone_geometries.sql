BEGIN;

ALTER TABLE belgrade_delivery_zones
    ADD COLUMN IF NOT EXISTS geometry jsonb
    CHECK (geometry IS NULL OR (jsonb_typeof(geometry) = 'object' AND geometry->>'type' IN ('Polygon', 'MultiPolygon')));

COMMIT;
