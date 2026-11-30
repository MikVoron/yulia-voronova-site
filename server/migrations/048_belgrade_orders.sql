BEGIN;

CREATE TABLE IF NOT EXISTS belgrade_shop_products (
    id text PRIMARY KEY,
    unit_price_rsd integer NOT NULL CHECK (unit_price_rsd BETWEEN 1 AND 100000),
    orderable boolean NOT NULL DEFAULT true,
    stock_packs integer NOT NULL DEFAULT 0 CHECK (stock_packs >= 0)
);

INSERT INTO belgrade_shop_products (id, unit_price_rsd) VALUES
    ('cutlets-chickpea-mushroom-dill', 390),
    ('chickpea-sweet-potato-cutlets', 420),
    ('red-lentil-cutlets', 350),
    ('cutlets-green-lentils-rice', 350),
    ('red-lentil-falafel', 490)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS belgrade_shop_orders (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_id uuid UNIQUE NOT NULL,
    request_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    locale text NOT NULL CHECK (locale IN ('ru', 'sr-Latn', 'en')),
    customer_name text NOT NULL,
    email text NOT NULL,
    phone text NOT NULL,
    fulfillment text NOT NULL CHECK (fulfillment IN ('pickup', 'delivery')),
    delivery_address text,
    subtotal_rsd integer NOT NULL CHECK (subtotal_rsd > 0),
    delivery_fee_rsd integer CHECK (delivery_fee_rsd >= 0),
    status text NOT NULL DEFAULT 'pending_confirmation'
        CHECK (status IN ('pending_confirmation', 'confirmed', 'completed', 'cancelled')),
    contact_consent_at timestamptz NOT NULL DEFAULT now(),
    CHECK ((fulfillment = 'delivery') = (delivery_address IS NOT NULL)),
    CHECK (fulfillment <> 'pickup' OR (delivery_fee_rsd IS NOT NULL AND delivery_fee_rsd = 0))
);

CREATE TABLE IF NOT EXISTS belgrade_shop_order_lines (
    order_id bigint NOT NULL REFERENCES belgrade_shop_orders (id),
    product_id text NOT NULL REFERENCES belgrade_shop_products (id),
    quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 99),
    unit_price_rsd integer NOT NULL CHECK (unit_price_rsd > 0),
    reserved_packs integer NOT NULL CHECK (reserved_packs BETWEEN 0 AND quantity),
    PRIMARY KEY (order_id, product_id)
);

GRANT SELECT, UPDATE ON belgrade_shop_products TO smartplate;
GRANT SELECT, INSERT ON belgrade_shop_orders, belgrade_shop_order_lines TO smartplate;
GRANT USAGE, SELECT ON SEQUENCE belgrade_shop_orders_id_seq TO smartplate;

COMMIT;
