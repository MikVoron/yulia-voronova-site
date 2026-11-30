BEGIN;

CREATE TABLE IF NOT EXISTS belgrade_delivery_settings (
    id boolean PRIMARY KEY DEFAULT true CHECK (id),
    enabled boolean NOT NULL DEFAULT true,
    free_from_rsd integer CHECK (free_from_rsd > 0),
    version integer NOT NULL DEFAULT 1 CHECK (version > 0)
);

INSERT INTO belgrade_delivery_settings (free_from_rsd) VALUES (5000)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS belgrade_delivery_zones (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
    fee_rsd integer NOT NULL CHECK (fee_rsd BETWEEN 0 AND 100000),
    state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft', 'active', 'disabled')),
    display_order integer NOT NULL DEFAULT 0 CHECK (display_order BETWEEN 0 AND 10000),
    rules jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(rules) = 'array'),
    version integer NOT NULL DEFAULT 1 CHECK (version > 0)
);

INSERT INTO belgrade_delivery_zones (id, name, fee_rsd, display_order) VALUES
    ('9cfa4b41-1765-4ed4-aa8d-ec176bac8861', 'Зона 1', 300, 1),
    ('9cfa4b41-1765-4ed4-aa8d-ec176bac8862', 'Зона 2', 450, 2),
    ('9cfa4b41-1765-4ed4-aa8d-ec176bac8863', 'Зона 3', 600, 3)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS belgrade_delivery_changes (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_id uuid NOT NULL,
    zone_id uuid REFERENCES belgrade_delivery_zones (id),
    previous jsonb,
    current jsonb NOT NULL,
    changed_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, UPDATE ON belgrade_delivery_settings TO smartplate;
GRANT SELECT, INSERT, UPDATE ON belgrade_delivery_zones TO smartplate;
GRANT INSERT ON belgrade_delivery_changes TO smartplate;
GRANT USAGE ON SEQUENCE belgrade_delivery_changes_id_seq TO smartplate;

COMMIT;
