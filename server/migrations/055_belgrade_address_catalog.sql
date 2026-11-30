BEGIN;

CREATE TABLE IF NOT EXISTS belgrade_address_imports (
    id text PRIMARY KEY CHECK (id ~ '^[0-9a-f]{64}$'),
    streets_sha256 text NOT NULL CHECK (streets_sha256 ~ '^[0-9a-f]{64}$'),
    houses_sha256 text NOT NULL CHECK (houses_sha256 ~ '^[0-9a-f]{64}$'),
    source_srid integer NOT NULL CHECK (source_srid = 25834),
    imported_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS belgrade_addresses (
    import_id text NOT NULL REFERENCES belgrade_address_imports (id),
    address_id text NOT NULL CHECK (address_id ~ '^[0-9]+$'),
    street_id text NOT NULL CHECK (street_id ~ '^[0-9]+$'),
    settlement_id text NOT NULL CHECK (settlement_id ~ '^[0-9]+$'),
    district text NOT NULL,
    street text NOT NULL,
    house text NOT NULL,
    district_key text NOT NULL,
    street_key text NOT NULL,
    house_key text NOT NULL,
    easting double precision NOT NULL,
    northing double precision NOT NULL,
    PRIMARY KEY (import_id, address_id)
);

CREATE INDEX IF NOT EXISTS belgrade_addresses_lookup_idx
    ON belgrade_addresses (import_id, street_key, house_key, district_key);

GRANT SELECT ON belgrade_address_imports, belgrade_addresses TO smartplate;

COMMIT;
